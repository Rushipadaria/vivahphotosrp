import io
import zipfile
from datetime import date, datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.config.database import get_db
from app.middleware.auth import require_client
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
from app.services.media_service import resolve_storage_path
from app.utils.helpers import safe_filename

router = APIRouter(prefix="/api/client", tags=["Client Portal"])


class SelectionUpdate(BaseModel):
    media_file_id: int
    status: str = Field(..., pattern="^(pending|selected|rejected)$")
    client_note: Optional[str] = None


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=255)
    phone: Optional[str] = Field(default=None, min_length=7, max_length=30)
    alternate_phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    country: Optional[str] = None


def _get_owned_album(db: Session, album_id: int, client: Client) -> Album:
    album = (
        db.query(Album)
        .filter(
            Album.id == album_id,
            Album.client_id == client.id,
            Album.is_published.is_(True),
        )
        .first()
    )
    if not album:
        raise HTTPException(status_code=404, detail="Album not found or not available.")
    return album


@router.get("/dashboard")
def client_dashboard(
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    user, client = auth
    today = date.today()

    bookings = (
        db.query(Booking)
        .options(joinedload(Booking.services))
        .filter(Booking.client_id == client.id)
        .order_by(Booking.event_date.desc())
        .all()
    )
    upcoming = [b for b in bookings if b.event_date >= today and b.booking_status != "cancelled"]

    total_cost = sum(float(b.total_amount or 0) for b in bookings if b.booking_status != "cancelled")
    total_paid = sum(float(b.paid_amount or 0) for b in bookings if b.booking_status != "cancelled")
    total_remaining = sum(float(b.remaining_amount or 0) for b in bookings if b.booking_status != "cancelled")

    albums_count = (
        db.query(Album)
        .filter(Album.client_id == client.id, Album.is_published.is_(True), Album.parent_album_id.is_(None))
        .count()
    )
    notifications = (
        db.query(Notification)
        .filter(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc())
        .limit(8)
        .all()
    )

    return {
        "client": {
            "id": client.id,
            "client_code": client.client_code,
            "full_name": client.full_name,
            "email": client.email,
            "phone": client.phone,
        },
        "payment_summary": {
            "total_cost": round(total_cost, 2),
            "total_paid": round(total_paid, 2),
            "remaining_amount": round(total_remaining, 2),
        },
        "albums_count": albums_count,
        "upcoming_events": [
            {
                "id": b.id,
                "booking_code": b.booking_code,
                "event_type": b.event_type,
                "event_date": str(b.event_date),
                "event_time": b.event_time or "",
                "event_location": b.event_location,
                "booking_status": b.booking_status,
                "selected_services": [s.service_name for s in b.services],
            }
            for b in upcoming
        ],
        "recent_bookings": [
            {
                "id": b.id,
                "booking_code": b.booking_code,
                "event_type": b.event_type,
                "event_date": str(b.event_date),
                "event_location": b.event_location,
                "booking_status": b.booking_status,
                "payment_status": b.payment_status,
                "total_amount": float(b.total_amount or 0),
                "advance_amount": float(b.advance_amount or 0),
                "paid_amount": float(b.paid_amount or 0),
                "remaining_amount": float(b.remaining_amount or 0),
            }
            for b in bookings[:5]
        ],
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "is_read": n.is_read,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in notifications
        ],
    }


@router.get("/bookings")
def client_bookings(
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    _, client = auth
    bookings = (
        db.query(Booking)
        .options(joinedload(Booking.services))
        .filter(Booking.client_id == client.id)
        .order_by(Booking.event_date.desc())
        .all()
    )
    return [
        {
            "id": b.id,
            "booking_code": b.booking_code,
            "event_type": b.event_type,
            "event_date": str(b.event_date),
            "event_time": b.event_time or "",
            "end_date": str(b.end_date) if b.end_date else None,
            "event_location": b.event_location,
            "booking_status": b.booking_status,
            "payment_status": b.payment_status,
            "total_amount": float(b.total_amount or 0),
            "advance_amount": float(b.advance_amount or 0),
            "paid_amount": float(b.paid_amount or 0),
            "remaining_amount": float(b.remaining_amount or 0),
            "special_instructions": b.special_instructions or "",
            "services": [s.service_name for s in b.services],
        }
        for b in bookings
    ]


@router.get("/payments")
def client_payments(
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    _, client = auth
    bookings = db.query(Booking).filter(Booking.client_id == client.id, Booking.booking_status != "cancelled").all()
    payments = (
        db.query(Payment)
        .options(joinedload(Payment.booking))
        .filter(Payment.client_id == client.id)
        .order_by(Payment.payment_date.desc(), Payment.id.desc())
        .all()
    )
    return {
        "summary": {
            "total_cost": round(sum(float(b.total_amount or 0) for b in bookings), 2),
            "total_advance": round(sum(float(b.advance_amount or 0) for b in bookings), 2),
            "total_paid": round(sum(float(b.paid_amount or 0) for b in bookings), 2),
            "remaining_amount": round(sum(float(b.remaining_amount or 0) for b in bookings), 2),
        },
        "history": [
            {
                "id": p.id,
                "booking_code": p.booking.booking_code if p.booking else "",
                "event_type": p.booking.event_type if p.booking else "",
                "amount": float(p.amount or 0),
                "payment_type": p.payment_type,
                "payment_method": p.payment_method,
                "payment_date": str(p.payment_date),
                "transaction_reference": p.transaction_reference or "",
                "payment_status": p.payment_status,
                "notes": p.notes or "",
            }
            for p in payments
        ],
    }


@router.get("/albums")
def client_list_albums(
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    _, client = auth
    albums = (
        db.query(Album)
        .filter(Album.client_id == client.id, Album.is_published.is_(True))
        .order_by(Album.created_at.desc())
        .all()
    )
    result = []
    for a in albums:
        photos_count = db.query(MediaFile).filter(MediaFile.album_id == a.id, MediaFile.media_type == "photo").count()
        videos_count = db.query(MediaFile).filter(MediaFile.album_id == a.id, MediaFile.media_type == "video").count()
        selected_count = (
            db.query(PhotoSelection)
            .filter(PhotoSelection.album_id == a.id, PhotoSelection.client_id == client.id, PhotoSelection.status == "selected")
            .count()
        )
        result.append({
            "id": a.id,
            "parent_album_id": a.parent_album_id,
            "title": a.title,
            "description": a.description or "",
            "cover_url": f"/api/client/albums/{a.id}/cover" if a.cover_image_path else (
                f"/api/client/media/{a.cover_media_id}/thumb" if a.cover_media_id else None
            ),
            "allow_downloads": a.allow_downloads,
            "allow_selection": a.allow_selection,
            "selection_submitted": a.selection_submitted,
            "photos_count": photos_count,
            "videos_count": videos_count,
            "selected_count": selected_count,
            "created_at": a.created_at.isoformat() if a.created_at else None,
        })
    return result


@router.get("/albums/{album_id}/cover")
def client_album_cover(
    album_id: int,
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    _, client = auth
    album = _get_owned_album(db, album_id, client)
    if not album.cover_image_path:
        raise HTTPException(status_code=404, detail="Cover image not found.")
    path = resolve_storage_path(album.cover_image_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Cover file missing.")
    return FileResponse(path)


@router.get("/albums/{album_id}")
def client_album_detail(
    album_id: int,
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    _, client = auth
    album = _get_owned_album(db, album_id, client)

    media = (
        db.query(MediaFile)
        .filter(MediaFile.album_id == album.id, MediaFile.client_id == client.id)
        .order_by(MediaFile.display_order.asc(), MediaFile.id.asc())
        .all()
    )
    sel_map = {
        s.media_file_id: s
        for s in db.query(PhotoSelection)
        .filter(PhotoSelection.album_id == album.id, PhotoSelection.client_id == client.id)
        .all()
    }
    sub_albums = (
        db.query(Album)
        .filter(Album.parent_album_id == album.id, Album.client_id == client.id, Album.is_published.is_(True))
        .all()
    )

    selected_count = sum(1 for m in media if m.media_type == "photo" and sel_map.get(m.id) and sel_map[m.id].status == "selected")
    rejected_count = sum(1 for m in media if m.media_type == "photo" and sel_map.get(m.id) and sel_map[m.id].status == "rejected")

    return {
        "id": album.id,
        "title": album.title,
        "description": album.description or "",
        "allow_downloads": album.allow_downloads,
        "allow_selection": album.allow_selection,
        "selection_submitted": album.selection_submitted,
        "selection_submitted_at": album.selection_submitted_at.isoformat() if album.selection_submitted_at else None,
        "selected_count": selected_count,
        "rejected_count": rejected_count,
        "sub_albums": [{"id": sa.id, "title": sa.title, "description": sa.description or ""} for sa in sub_albums],
        "media": [
            {
                "id": m.id,
                "media_type": m.media_type,
                "original_filename": m.original_filename,
                "mime_type": m.mime_type,
                "file_size_bytes": m.file_size_bytes,
                "width": m.width,
                "height": m.height,
                "description": m.description or "",
                "selection_status": sel_map[m.id].status if m.id in sel_map else "pending",
                "client_note": sel_map[m.id].client_note if m.id in sel_map else "",
                "thumb_url": f"/api/client/media/{m.id}/thumb",
                "file_url": f"/api/client/media/{m.id}/file",
            }
            for m in media
        ],
    }


@router.get("/videos")
def client_list_videos(
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    _, client = auth
    rows = (
        db.query(MediaFile, Album)
        .join(Album, MediaFile.album_id == Album.id)
        .filter(
            MediaFile.client_id == client.id,
            MediaFile.media_type == "video",
            Album.client_id == client.id,
            Album.is_published.is_(True),
        )
        .order_by(MediaFile.created_at.desc())
        .all()
    )
    return [
        {
            "id": m.id,
            "album_id": a.id,
            "album_title": a.title,
            "original_filename": m.original_filename,
            "file_size_bytes": m.file_size_bytes,
            "description": m.description or "",
            "allow_downloads": a.allow_downloads,
            "stream_url": f"/api/client/media/{m.id}/file",
            "download_url": f"/api/client/media/{m.id}/download",
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m, a in rows
    ]


@router.post("/albums/{album_id}/selection")
def update_photo_selection(
    album_id: int,
    payload: SelectionUpdate,
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    _, client = auth
    album = _get_owned_album(db, album_id, client)
    if not album.allow_selection:
        raise HTTPException(status_code=403, detail="Photo selection is currently disabled for this album.")
    if album.selection_submitted:
        raise HTTPException(status_code=403, detail="Your final selection has already been submitted. Contact Vivah Photos Bharuch to reopen selection.")

    media = (
        db.query(MediaFile)
        .filter(MediaFile.id == payload.media_file_id, MediaFile.album_id == album.id, MediaFile.client_id == client.id)
        .first()
    )
    if not media:
        raise HTTPException(status_code=404, detail="Photo not found in this album.")

    sel = (
        db.query(PhotoSelection)
        .filter(PhotoSelection.media_file_id == media.id, PhotoSelection.client_id == client.id)
        .first()
    )
    if sel:
        sel.status = payload.status
        if payload.client_note is not None:
            sel.client_note = payload.client_note
    else:
        sel = PhotoSelection(
            album_id=album.id,
            media_file_id=media.id,
            client_id=client.id,
            status=payload.status,
            client_note=payload.client_note,
        )
        db.add(sel)
    db.commit()

    selected_count = (
        db.query(PhotoSelection)
        .filter(PhotoSelection.album_id == album.id, PhotoSelection.client_id == client.id, PhotoSelection.status == "selected")
        .count()
    )
    rejected_count = (
        db.query(PhotoSelection)
        .filter(PhotoSelection.album_id == album.id, PhotoSelection.client_id == client.id, PhotoSelection.status == "rejected")
        .count()
    )
    return {
        "media_file_id": media.id,
        "status": sel.status,
        "selected_count": selected_count,
        "rejected_count": rejected_count,
    }


@router.post("/albums/{album_id}/submit-selection")
def submit_final_selection(
    album_id: int,
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    _, client = auth
    album = _get_owned_album(db, album_id, client)
    if not album.allow_selection:
        raise HTTPException(status_code=403, detail="Photo selection is disabled for this album.")

    selected_count = (
        db.query(PhotoSelection)
        .filter(PhotoSelection.album_id == album.id, PhotoSelection.client_id == client.id, PhotoSelection.status == "selected")
        .count()
    )
    album.selection_submitted = True
    album.selection_submitted_at = datetime.now(timezone.utc)
    db.commit()

    # Notify admin users
    admins = db.query(User).filter(User.role == "admin", User.is_active.is_(True)).all()
    for adm in admins:
        db.add(
            Notification(
                user_id=adm.id,
                title="Client Selection Submitted",
                message=f"{client.full_name} submitted {selected_count} selected photo(s) for '{album.title}'.",
                notification_type="selection",
            )
        )
    db.commit()

    return {
        "message": f"Final selection submitted ({selected_count} photos selected).",
        "selected_count": selected_count,
        "selection_submitted_at": album.selection_submitted_at.isoformat(),
    }


# ---------------------------------------------------------------------------
# SECURE PRIVATE MEDIA SERVING & ZIP DOWNLOADS
# ---------------------------------------------------------------------------
def _get_owned_media(db: Session, media_id: int, client: Client) -> tuple[MediaFile, Album]:
    media = db.query(MediaFile).filter(MediaFile.id == media_id, MediaFile.client_id == client.id).first()
    if not media:
        raise HTTPException(status_code=404, detail="Media file not found.")
    album = _get_owned_album(db, media.album_id, client)
    return media, album


@router.get("/media/{media_id}/thumb")
def client_media_thumb(
    media_id: int,
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    _, client = auth
    media, _ = _get_owned_media(db, media_id, client)
    path = resolve_storage_path(media.thumbnail_path or media.storage_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail="File missing from storage.")
    return FileResponse(path, media_type="image/jpeg" if media.thumbnail_path else media.mime_type)


@router.get("/media/{media_id}/file")
def client_media_file(
    media_id: int,
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    _, client = auth
    media, _ = _get_owned_media(db, media_id, client)
    path = resolve_storage_path(media.storage_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail="File missing from storage.")
    return FileResponse(path, media_type=media.mime_type)


@router.get("/media/{media_id}/download")
def client_media_download(
    media_id: int,
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    _, client = auth
    media, album = _get_owned_media(db, media_id, client)
    if not album.allow_downloads:
        raise HTTPException(status_code=403, detail="Downloads are disabled for this album.")
    path = resolve_storage_path(media.storage_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail="File missing from storage.")
    return FileResponse(
        path,
        media_type=media.mime_type,
        filename=safe_filename(media.original_filename),
        headers={"Content-Disposition": f'attachment; filename="{safe_filename(media.original_filename)}"'},
    )


def _stream_zip(files: list[MediaFile], zip_filename: str) -> StreamingResponse:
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
    return StreamingResponse(
        buf,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{safe_filename(zip_filename)}"'},
    )


@router.get("/albums/{album_id}/download-all")
def client_download_all_zip(
    album_id: int,
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    _, client = auth
    album = _get_owned_album(db, album_id, client)
    if not album.allow_downloads:
        raise HTTPException(status_code=403, detail="Downloads are currently disabled for this album.")
    files = (
        db.query(MediaFile)
        .filter(MediaFile.album_id == album.id, MediaFile.client_id == client.id, MediaFile.media_type == "photo")
        .order_by(MediaFile.display_order.asc(), MediaFile.id.asc())
        .all()
    )
    if not files:
        raise HTTPException(status_code=404, detail="No photos found in this album.")
    return _stream_zip(files, f"{album.title}_all_photos.zip")


@router.get("/albums/{album_id}/download-selected")
def client_download_selected_zip(
    album_id: int,
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    _, client = auth
    album = _get_owned_album(db, album_id, client)
    if not album.allow_downloads:
        raise HTTPException(status_code=403, detail="Downloads are currently disabled for this album.")
    selected_ids = [
        s.media_file_id
        for s in db.query(PhotoSelection)
        .filter(PhotoSelection.album_id == album.id, PhotoSelection.client_id == client.id, PhotoSelection.status == "selected")
        .all()
    ]
    if not selected_ids:
        raise HTTPException(status_code=404, detail="You have not selected any photos in this album yet.")
    files = (
        db.query(MediaFile)
        .filter(MediaFile.id.in_(selected_ids), MediaFile.client_id == client.id, MediaFile.media_type == "photo")
        .all()
    )
    return _stream_zip(files, f"{album.title}_selected_photos.zip")


# ---------------------------------------------------------------------------
# PROFILE UPDATE
# ---------------------------------------------------------------------------
@router.put("/profile")
def client_update_profile(
    payload: ProfileUpdate,
    auth: tuple[User, Client] = Depends(require_client),
    db: Session = Depends(get_db),
):
    user, client = auth
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(client, k, v)
    if "full_name" in data and data["full_name"]:
        user.full_name = data["full_name"]
    if "phone" in data and data["phone"]:
        user.phone = data["phone"]
    db.commit()
    return {"message": "Profile updated successfully."}
