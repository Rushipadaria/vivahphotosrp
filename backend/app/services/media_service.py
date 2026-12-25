import io
import uuid
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, UploadFile, status
from PIL import Image, ImageOps

from app.config.settings import settings
from app.utils.helpers import folder_slug, safe_filename

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_VIDEO_EXTENSIONS = {".mp4"}

ALLOWED_IMAGE_MIME = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
ALLOWED_VIDEO_MIME = {"video/mp4"}


def _ensure_within_upload_root(target: Path) -> Path:
    root = settings.upload_root.resolve()
    resolved = target.resolve()
    if not str(resolved).startswith(str(root)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid storage path.",
        )
    return resolved


def resolve_storage_path(relative_path: str) -> Path:
    rel = relative_path.lstrip("/\\")
    full = settings.upload_root / rel
    return _ensure_within_upload_root(full)


async def save_client_media(
    upload: UploadFile,
    client_id: int,
    album_id: int,
    subfolder: Optional[str] = None,
) -> dict:
    orig_name = safe_filename(upload.filename or "upload")
    ext = Path(orig_name).suffix.lower()

    if ext in ALLOWED_IMAGE_EXTENSIONS:
        media_type = "photo"
        max_bytes = settings.MAX_IMAGE_SIZE_MB * 1024 * 1024
        default_sub = "photos"
    elif ext in ALLOWED_VIDEO_EXTENSIONS:
        media_type = "video"
        max_bytes = settings.MAX_VIDEO_SIZE_MB * 1024 * 1024
        default_sub = "videos"
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Allowed: JPG, JPEG, PNG, WebP, MP4.",
        )

    content = await upload.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail=f"File '{orig_name}' is empty.")
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File '{orig_name}' exceeds maximum allowed size.",
        )

    sub = subfolder or default_sub
    rel_dir = Path("clients") / f"client_{client_id}" / "events" / f"event_{album_id}" / sub
    abs_dir = _ensure_within_upload_root(settings.upload_root / rel_dir)
    abs_dir.mkdir(parents=True, exist_ok=True)

    stored_name = f"{uuid.uuid4().hex}{ext}"
    abs_path = abs_dir / stored_name
    rel_path = (rel_dir / stored_name).as_posix()

    width = None
    height = None
    thumb_rel_path = None

    if media_type == "photo":
        try:
            with Image.open(io.BytesIO(content)) as img:
                img.verify()
        except Exception:
            raise HTTPException(
                status_code=400,
                detail=f"File '{orig_name}' is not a valid image.",
            )

        abs_path.write_bytes(content)

        # Generate optimized thumbnail
        try:
            with Image.open(io.BytesIO(content)) as img:
                img = ImageOps.exif_transpose(img)
                width, height = img.size
                if img.mode in ("RGBA", "P"):
                    img = img.convert("RGB")
                img.thumbnail((640, 640), Image.Resampling.LANCZOS)
                thumb_dir = abs_dir / "thumbs"
                thumb_dir.mkdir(parents=True, exist_ok=True)
                thumb_name = f"{uuid.uuid4().hex}.jpg"
                thumb_abs = thumb_dir / thumb_name
                img.save(thumb_abs, format="JPEG", quality=82, optimize=True)
                thumb_rel_path = (rel_dir / "thumbs" / thumb_name).as_posix()
        except Exception:
            thumb_rel_path = rel_path
    else:
        abs_path.write_bytes(content)

    mime_type = upload.content_type or ("video/mp4" if media_type == "video" else "image/jpeg")
    if media_type == "photo" and mime_type not in ALLOWED_IMAGE_MIME:
        mime_type = f"image/{'jpeg' if ext in ('.jpg', '.jpeg') else ext.lstrip('.')}"
    elif media_type == "video":
        mime_type = "video/mp4"

    return {
        "media_type": media_type,
        "original_filename": orig_name,
        "stored_filename": stored_name,
        "storage_path": rel_path,
        "thumbnail_path": thumb_rel_path,
        "mime_type": mime_type,
        "file_size_bytes": len(content),
        "width": width,
        "height": height,
    }


async def save_public_image(upload: UploadFile, area: str, category: str = "general") -> dict:
    """Save public website/portfolio images into /uploads/portfolio/{category} or /uploads/website/{area}."""
    orig_name = safe_filename(upload.filename or "image.jpg")
    ext = Path(orig_name).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported image format '{ext}'. Allowed: JPG, JPEG, PNG, WebP.",
        )

    content = await upload.read()
    max_bytes = settings.MAX_IMAGE_SIZE_MB * 1024 * 1024
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded image is empty.")
    if len(content) > max_bytes:
        raise HTTPException(status_code=400, detail="Image exceeds maximum allowed size.")

    try:
        with Image.open(io.BytesIO(content)) as img:
            img.verify()
    except Exception:
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid image.")

    cat_slug = folder_slug(category)
    if area == "portfolio":
        rel_dir = Path("portfolio") / cat_slug
    else:
        rel_dir = Path("website") / folder_slug(area)

    abs_dir = _ensure_within_upload_root(settings.upload_root / rel_dir)
    abs_dir.mkdir(parents=True, exist_ok=True)

    stored_name = f"{uuid.uuid4().hex}{ext}"
    abs_path = abs_dir / stored_name
    abs_path.write_bytes(content)
    rel_path = (rel_dir / stored_name).as_posix()

    thumb_rel_path = rel_path
    try:
        with Image.open(io.BytesIO(content)) as img:
            img = ImageOps.exif_transpose(img)
            if img.mode in ("RGBA", "P"):
                img = img.convert("RGB")
            img.thumbnail((800, 800), Image.Resampling.LANCZOS)
            thumb_dir = abs_dir / "thumbs"
            thumb_dir.mkdir(parents=True, exist_ok=True)
            thumb_name = f"{uuid.uuid4().hex}.jpg"
            img.save(thumb_dir / thumb_name, format="JPEG", quality=85, optimize=True)
            thumb_rel_path = (rel_dir / "thumbs" / thumb_name).as_posix()
    except Exception:
        pass

    return {
        "image_path": rel_path,
        "thumbnail_path": thumb_rel_path,
        "original_filename": orig_name,
        "file_size_bytes": len(content),
    }


def delete_storage_file(relative_path: Optional[str]) -> None:
    if not relative_path:
        return
    try:
        p = resolve_storage_path(relative_path)
        if p.exists() and p.is_file():
            p.unlink()
    except Exception:
        pass
