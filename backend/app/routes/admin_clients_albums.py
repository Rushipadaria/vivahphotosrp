import io
import zipfile
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import FileResponse, StreamingResponse
import re
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.config.database import get_db
from app.middleware.auth import log_audit, require_admin
from app.models.models import (
    Album,
    Booking,
    Client,
    MediaFile,
    Notification,
    Payment,
    PhotoSelection,
    User,
)
from app.services.auth_service import hash_password
from app.services.media_service import delete_storage_file, resolve_storage_path, save_client_media
from app.utils.helpers import generate_client_code, safe_filename

router = APIRouter(prefix="/api/admin", tags=["Admin - Clients, Albums & Selections"])


# ---------------------------------------------------------------------------
# SCHEMAS
# ---------------------------------------------------------------------------
class ClientCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=255)
    email: str = Field(..., min_length=3, max_length=255)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", v):
            raise ValueError("Please enter a valid email address.")
        return v
    phone: str = Field(..., min_length=7, max_length=30)
    alternate_phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    country: Optional[str] = "India"
    notes: Optional[str] = None
    create_login: bool = False
    password: Optional[str] = Field(default=None, min_length=8)


class ClientUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    alternate_phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    country: Optional[str] = None
    notes: Optional[str] = None
    is_active: Optional[bool] = None


class ClientPasswordReset(BaseModel):
    new_password: str = Field(..., min_length=8)


class AlbumCreate(BaseModel):
    client_id: int
    booking_id: Optional[int] = None
    parent_album_id: Optional[int] = None
    title: str = Field(..., min_length=2, max_length=255)
    description: Optional[str] = None
    is_published: bool = False
    allow_downloads: bool = True
    allow_selection: bool = True


class AlbumUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    is_published: Optional[bool] = None
    allow_downloads: Optional[bool] = None
    allow_selection: Optional[bool] = None
    selection_submitted: Optional[bool] = None
    cover_media_id: Optional[int] = None


class MediaUpdate(BaseModel):
    description: Optional[str] = None
    display_order: Optional[int] = None


# ---------------------------------------------------------------------------
# CLIENTS CRUD
# ---------------------------------------------------------------------------
@router.get("/clients")
def list_clients(
    search: Optional[str] = Query(default=None),
    active_only: bool = Query(default=False),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = db.query(Client).options(joinedload(Client.user))
    if active_only:
        q = q.filter(Client.is_active.is_(True))
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(
            or_(
                Client.full_name.ilike(like),
                Client.email.ilike(like),
                Client.phone.ilike(like),
                Client.client_code.ilike(like),
                Client.city.ilike(like),
            )
        )
    clients = q.order_by(Client.created_at.desc()).all()
    results = []
    for c in clients:
        bookings_count = db.query(Booking).filter(Booking.client_id == c.id).count()
        albums_count = db.query(Album).filter(Album.client_id == c.id, Album.parent_album_id.is_(None)).count()
        results.append({
            "id": c.id,
            "client_code": c.client_code,
            "full_name": c.full_name,
            "email": c.email,
            "phone": c.phone,
            "alternate_phone": c.alternate_phone or "",
            "address": c.address or "",
            "city": c.city or "",
            "country": c.country or "India",
            "notes": c.notes or "",
            "is_active": c.is_active,
            "has_login": c.user_id is not None,
            "login_email": c.user.email if c.user else None,
            "login_active": c.user.is_active if c.user else False,
            "bookings_count": bookings_count,
            "albums_count": albums_count,
            "created_at": c.created_at.isoformat() if c.created_at else None,
        })
    return results


@router.post("/clients")
def create_client(
    payload: ClientCreate,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user_id = None
    if payload.create_login:
        if not payload.password or len(payload.password) < 8:
            raise HTTPException(status_code=400, detail="Password must be at least 8 characters when creating login credentials.")
        if db.query(User).filter(User.email == payload.email.lower()).first():
            raise HTTPException(status_code=409, detail="A user account with this email already exists.")
        user = User(
            email=payload.email.lower(),
            password_hash=hash_password(payload.password),
            full_name=payload.full_name.strip(),
            phone=payload.phone.strip(),
            role="client",
            is_active=True,
        )
        db.add(user)
        db.flush()
        user_id = user.id

    client = Client(
        user_id=user_id,
        client_code=generate_client_code(db),
        full_name=payload.full_name.strip(),
        email=payload.email.lower(),
        phone=payload.phone.strip(),
        alternate_phone=payload.alternate_phone,
        address=payload.address,
        city=payload.city,
        country=payload.country or "India",
        notes=payload.notes,
        is_active=True,
    )
    db.add(client)
    db.commit()
    db.refresh(client)

    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "create_client", "client", client.id, f"Created client {client.full_name}", ip)
    return {
        "id": client.id,
        "client_code": client.client_code,
        "full_name": client.full_name,
        "email": client.email,
        "phone": client.phone,
        "has_login": client.user_id is not None,
    }


@router.get("/clients/{client_id}")
def get_client_detail(client_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    c = db.query(Client).options(joinedload(Client.user)).filter(Client.id == client_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Client not found.")

    bookings = db.query(Booking).filter(Booking.client_id == c.id).order_by(Booking.event_date.desc()).all()
    albums = db.query(Album).filter(Album.client_id == c.id).order_by(Album.created_at.desc()).all()
    payments = db.query(Payment).filter(Payment.client_id == c.id).order_by(Payment.payment_date.desc()).all()

    return {
        "id": c.id,
        "client_code": c.client_code,
        "full_name": c.full_name,
        "email": c.email,
        "phone": c.phone,
        "alternate_phone": c.alternate_phone or "",
        "address": c.address or "",
        "city": c.city or "",
        "country": c.country or "India",
        "notes": c.notes or "",
        "is_active": c.is_active,
        "has_login": c.user_id is not None,
        "login_email": c.user.email if c.user else None,
        "bookings": [
            {
                "id": b.id,
                "booking_code": b.booking_code,
                "event_type": b.event_type,
                "event_date": str(b.event_date),
                "event_location": b.event_location,
                "total_amount": float(b.total_amount or 0),
                "paid_amount": float(b.paid_amount or 0),
                "remaining_amount": float(b.remaining_amount or 0),
                "payment_status": b.payment_status,
                "booking_status": b.booking_status,
            }
            for b in bookings
        ],
        "albums": [
            {
                "id": a.id,
                "title": a.title,
                "is_published": a.is_published,
                "allow_downloads": a.allow_downloads,
                "allow_selection": a.allow_selection,
                "selection_submitted": a.selection_submitted,
                "media_count": db.query(MediaFile).filter(MediaFile.album_id == a.id).count(),
            }
            for a in albums
        ],
        "payments": [
            {
                "id": p.id,
                "booking_id": p.booking_id,
                "amount": float(p.amount or 0),
                "payment_type": p.payment_type,
                "payment_method": p.payment_method,
                "payment_date": str(p.payment_date),
                "payment_status": p.payment_status,
            }
            for p in payments
        ],
    }


@router.put("/clients/{client_id}")
def update_client(
    client_id: int,
    payload: ClientUpdate,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    c = db.query(Client).filter(Client.id == client_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Client not found.")

    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        if k == "email" and v:
            setattr(c, k, v.lower())
        else:
            setattr(c, k, v)

    if c.user_id and "is_active" in data:
        u = db.query(User).filter(User.id == c.user_id).first()
        if u:
            u.is_active = bool(data["is_active"])
    if c.user_id and "full_name" in data and data["full_name"]:
        u = db.query(User).filter(User.id == c.user_id).first()
        if u:
            u.full_name = data["full_name"]

    db.commit()
    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "update_client", "client", c.id, f"Updated client {c.full_name}", ip)
    return {"message": "Client updated successfully."}


@router.post("/clients/{client_id}/credentials")
def set_client_credentials(
    client_id: int,
    payload: ClientPasswordReset,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    c = db.query(Client).filter(Client.id == client_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Client not found.")

    if c.user_id:
        user = db.query(User).filter(User.id == c.user_id).first()
        if user:
            user.password_hash = hash_password(payload.new_password)
            user.is_active = True
            db.commit()
            msg = f"Client login password reset for {user.email}."
        else:
            raise HTTPException(status_code=404, detail="Linked user account not found.")
    else:
        existing = db.query(User).filter(User.email == c.email.lower()).first()
        if existing:
            raise HTTPException(status_code=409, detail="Email is already in use by another account.")
        user = User(
            email=c.email.lower(),
            password_hash=hash_password(payload.new_password),
            full_name=c.full_name,
            phone=c.phone,
            role="client",
            is_active=True,
        )
        db.add(user)
        db.flush()
        c.user_id = user.id
        db.commit()
        msg = f"Client login account created for {user.email}."

    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "set_client_credentials", "client", c.id, msg, ip)
    return {"message": msg, "login_email": c.email.lower()}


@router.delete("/clients/{client_id}")
def delete_client(
    client_id: int,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    c = db.query(Client).filter(Client.id == client_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Client not found.")
    has_bookings = db.query(Booking).filter(Booking.client_id == c.id).count() > 0
    if has_bookings:
        c.is_active = False
        if c.user_id:
            u = db.query(User).filter(User.id == c.user_id).first()
            if u:
                u.is_active = False
        db.commit()
        return {"message": "Client has booking records and was deactivated instead of deleted."}

    if c.user_id:
        u = db.query(User).filter(User.id == c.user_id).first()
        if u:
            db.delete(u)
    name = c.full_name
    db.delete(c)
    db.commit()
    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "delete_client", "client", client_id, f"Deleted client {name}", ip)
    return {"message": f"Client '{name}' deleted."}


# ---------------------------------------------------------------------------
# ALBUMS & MEDIA MANAGEMENT
# ---------------------------------------------------------------------------
def _album_summary(db: Session, a: Album) -> dict:
    total_media = db.query(MediaFile).filter(MediaFile.album_id == a.id).count()
    photos = db.query(MediaFile).filter(MediaFile.album_id == a.id, MediaFile.media_type == "photo").count()
    videos = db.query(MediaFile).filter(MediaFile.album_id == a.id, MediaFile.media_type == "video").count()
    selected = db.query(PhotoSelection).filter(PhotoSelection.album_id == a.id, PhotoSelection.status == "selected").count()
    rejected = db.query(PhotoSelection).filter(PhotoSelection.album_id == a.id, PhotoSelection.status == "rejected").count()
    sub_count = db.query(Album).filter(Album.parent_album_id == a.id).count()
    return {
        "id": a.id,
        "client_id": a.client_id,
        "client_name": a.client.full_name if a.client else "",
        "booking_id": a.booking_id,
        "parent_album_id": a.parent_album_id,
        "title": a.title,
        "description": a.description or "",
        "cover_media_id": a.cover_media_id,
        "cover_url": f"/api/admin/albums/{a.id}/cover" if a.cover_image_path else (
            f"/api/admin/media/{a.cover_media_id}/thumb" if a.cover_media_id else None
        ),
        "is_published": a.is_published,
        "allow_downloads": a.allow_downloads,
        "allow_selection": a.allow_selection,
        "selection_submitted": a.selection_submitted,
        "selection_submitted_at": a.selection_submitted_at.isoformat() if a.selection_submitted_at else None,
        "total_media": total_media,
        "photos_count": photos,
        "videos_count": videos,
        "selected_count": selected,
        "rejected_count": rejected,
        "sub_albums_count": sub_count,
        "created_at": a.created_at.isoformat() if a.created_at else None,
    }


@router.get("/albums")
def list_albums(
    client_id: Optional[int] = Query(default=None),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = db.query(Album).options(joinedload(Album.client))
    if client_id:
        q = q.filter(Album.client_id == client_id)
    albums = q.order_by(Album.created_at.desc()).all()
    return [_album_summary(db, a) for a in albums]


@router.post("/albums")
def create_album(
    payload: AlbumCreate,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    client = db.query(Client).filter(Client.id == payload.client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found.")

    album = Album(**payload.model_dump())
    db.add(album)
    db.commit()
    db.refresh(album)

    if album.is_published and client.user_id:
        db.add(
            Notification(
                user_id=client.user_id,
                title="New Gallery Published",
                message=f"Your album '{album.title}' is now available in your client dashboard.",
                notification_type="album",
            )
        )
        db.commit()

    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "create_album", "album", album.id, f"Created album '{album.title}' for {client.full_name}", ip)
    return _album_summary(db, album)


@router.get("/albums/{album_id}")
def get_album_detail(album_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    album = db.query(Album).options(joinedload(Album.client)).filter(Album.id == album_id).first()
    if not album:
        raise HTTPException(status_code=404, detail="Album not found.")

    media = (
        db.query(MediaFile)
        .filter(MediaFile.album_id == album.id)
        .order_by(MediaFile.display_order.asc(), MediaFile.id.asc())
        .all()
    )
    sel_map = {
        s.media_file_id: s
        for s in db.query(PhotoSelection).filter(PhotoSelection.album_id == album.id).all()
    }
    sub_albums = db.query(Album).filter(Album.parent_album_id == album.id).order_by(Album.created_at.asc()).all()

    data = _album_summary(db, album)
    data["sub_albums"] = [_album_summary(db, sa) for sa in sub_albums]
    data["media"] = [
        {
            "id": m.id,
            "media_type": m.media_type,
            "original_filename": m.original_filename,
            "mime_type": m.mime_type,
            "file_size_bytes": m.file_size_bytes,
            "width": m.width,
            "height": m.height,
            "description": m.description or "",
            "display_order": m.display_order,
            "selection_status": sel_map[m.id].status if m.id in sel_map else "pending",
            "client_note": sel_map[m.id].client_note if m.id in sel_map else "",
            "thumb_url": f"/api/admin/media/{m.id}/thumb",
            "file_url": f"/api/admin/media/{m.id}/file",
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in media
    ]
    return data


@router.put("/albums/{album_id}")
def update_album(
    album_id: int,
    payload: AlbumUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    album = db.query(Album).options(joinedload(Album.client)).filter(Album.id == album_id).first()
    if not album:
        raise HTTPException(status_code=404, detail="Album not found.")
    was_published = album.is_published
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(album, k, v)
    if "selection_submitted" in data and data["selection_submitted"] is False:
        album.selection_submitted_at = None
    db.commit()

    if not was_published and album.is_published and album.client and album.client.user_id:
        db.add(
            Notification(
                user_id=album.client.user_id,
                title="Gallery Available",
                message=f"Your album '{album.title}' has been published.",
                notification_type="album",
            )
        )
        db.commit()

    return _album_summary(db, album)


@router.post("/albums/{album_id}/cover")
async def upload_album_cover(
    album_id: int,
    file: UploadFile = File(...),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    album = db.query(Album).filter(Album.id == album_id).first()
    if not album:
        raise HTTPException(status_code=404, detail="Album not found.")
    saved = await save_client_media(file, album.client_id, album.id, subfolder="album_covers")
    if saved["media_type"] != "photo":
        raise HTTPException(status_code=400, detail="Album cover must be an image file.")
    delete_storage_file(album.cover_image_path)
    album.cover_image_path = saved["storage_path"]
    db.commit()
    return {"message": "Album cover updated.", "cover_url": f"/api/admin/albums/{album.id}/cover"}


@router.get("/albums/{album_id}/cover")
def serve_admin_album_cover(album_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    album = db.query(Album).filter(Album.id == album_id).first()
    if not album or not album.cover_image_path:
        raise HTTPException(status_code=404, detail="Cover image not found.")
    p = resolve_storage_path(album.cover_image_path)
    if not p.exists():
        raise HTTPException(status_code=404, detail="Cover file missing.")
    return FileResponse(p)


@router.post("/albums/{album_id}/upload")
async def upload_album_media(
    album_id: int,
    request: Request,
    files: list[UploadFile] = File(...),
    description: Optional[str] = Form(default=""),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    album = db.query(Album).filter(Album.id == album_id).first()
    if not album:
        raise HTTPException(status_code=404, detail="Album not found.")

    uploaded = []
    errors = []
    for idx, f in enumerate(files):
        try:
            saved = await save_client_media(f, album.client_id, album.id)
            media = MediaFile(
                album_id=album.id,
                client_id=album.client_id,
                media_type=saved["media_type"],
                original_filename=saved["original_filename"],
                stored_filename=saved["stored_filename"],
                storage_path=saved["storage_path"],
                thumbnail_path=saved["thumbnail_path"],
                mime_type=saved["mime_type"],
                file_size_bytes=saved["file_size_bytes"],
                width=saved["width"],
                height=saved["height"],
                description=description or "",
                display_order=idx,
            )
            db.add(media)
            db.flush()
            if not album.cover_media_id and media.media_type == "photo":
                album.cover_media_id = media.id
            uploaded.append({"id": media.id, "filename": media.original_filename, "media_type": media.media_type})
        except HTTPException as exc:
            errors.append({"filename": f.filename, "error": exc.detail})
    db.commit()

    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "upload_album_media", "album", album.id, f"Uploaded {len(uploaded)} files", ip)
    return {"uploaded": uploaded, "errors": errors, "uploaded_count": len(uploaded)}


@router.put("/media/{media_id}")
def update_media_item(
    media_id: int,
    payload: MediaUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    m = db.query(MediaFile).filter(MediaFile.id == media_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Media file not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(m, k, v)
    db.commit()
    return {"message": "Media updated."}


@router.delete("/media/{media_id}")
def delete_media_item(
    media_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    m = db.query(MediaFile).filter(MediaFile.id == media_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Media file not found.")
    delete_storage_file(m.storage_path)
    delete_storage_file(m.thumbnail_path)
    album = db.query(Album).filter(Album.id == m.album_id).first()
    if album and album.cover_media_id == m.id:
        album.cover_media_id = None
    db.delete(m)
    db.commit()
    return {"message": "Media file deleted."}


@router.get("/media/{media_id}/thumb")
def serve_admin_media_thumb(media_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    m = db.query(MediaFile).filter(MediaFile.id == media_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Media not found.")
    path = resolve_storage_path(m.thumbnail_path or m.storage_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail="File not found on storage.")
    return FileResponse(path, media_type="image/jpeg" if m.thumbnail_path else m.mime_type)


@router.get("/media/{media_id}/file")
def serve_admin_media_file(media_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    m = db.query(MediaFile).filter(MediaFile.id == media_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Media not found.")
    path = resolve_storage_path(m.storage_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail="File not found on storage.")
    return FileResponse(path, media_type=m.mime_type, filename=m.original_filename)


@router.post("/albums/{album_id}/reopen-selection")
def reopen_album_selection(album_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    album = db.query(Album).filter(Album.id == album_id).first()
    if not album:
        raise HTTPException(status_code=404, detail="Album not found.")
    album.selection_submitted = False
    album.selection_submitted_at = None
    album.allow_selection = True
    db.commit()
    return {"message": "Photo selection reopened for client."}


@router.get("/albums/{album_id}/selected-zip")
def download_admin_selected_zip(album_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    album = db.query(Album).filter(Album.id == album_id).first()
    if not album:
        raise HTTPException(status_code=404, detail="Album not found.")
    selected_ids = [
        s.media_file_id
        for s in db.query(PhotoSelection)
        .filter(PhotoSelection.album_id == album.id, PhotoSelection.status == "selected")
        .all()
    ]
    files = db.query(MediaFile).filter(MediaFile.id.in_(selected_ids)).all() if selected_ids else []
    if not files:
        raise HTTPException(status_code=404, detail="No selected photos found in this album.")

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_STORED) as zf:
        used_names: set[str] = set()
        for f in files:
            p = resolve_storage_path(f.storage_path)
            if not p.exists():
                continue
            name = safe_filename(f.original_filename)
            if name in used_names:
                name = f"{f.id}_{name}"
            used_names.add(name)
            zf.write(p, arcname=name)
    buf.seek(0)
    zip_name = f"{safe_filename(album.title)}_selected_photos.zip"
    return StreamingResponse(
        buf,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{zip_name}"'},
    )


@router.delete("/albums/{album_id}")
def delete_album(album_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    album = db.query(Album).filter(Album.id == album_id).first()
    if not album:
        raise HTTPException(status_code=404, detail="Album not found.")
    for m in db.query(MediaFile).filter(MediaFile.album_id == album.id).all():
        delete_storage_file(m.storage_path)
        delete_storage_file(m.thumbnail_path)
    delete_storage_file(album.cover_image_path)
    db.delete(album)
    db.commit()
    return {"message": "Album deleted."}
