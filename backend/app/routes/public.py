from pathlib import Path
from typing import Optional
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
import re
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.models.models import (
    ContactMessage,
    PortfolioCategory,
    PortfolioItem,
    Service,
    SiteSetting,
    Testimonial,
    YouTubeVideo,
)
from app.services.media_service import resolve_storage_path

router = APIRouter(prefix="/api/public", tags=["Public Website"])

OFFICIAL_WHATSAPP_NUMBER = "919898714618"


class ContactFormRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=255)
    phone: str = Field(..., min_length=7, max_length=40)
    email: str = Field(..., min_length=3, max_length=255)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", v):
            raise ValueError("Please enter a valid email address.")
        return v
    event_type: str = Field(..., min_length=2, max_length=150)
    event_date: Optional[str] = Field(default="", max_length=40)
    event_location: str = Field(..., min_length=2, max_length=300)
    message: str = Field(..., min_length=5, max_length=3000)


@router.get("/settings")
def get_public_settings(db: Session = Depends(get_db)):
    rows = db.query(SiteSetting).all()
    data = {r.setting_key: r.setting_value or "" for r in rows}
    return data


@router.get("/services")
def list_public_services(db: Session = Depends(get_db)):
    items = (
        db.query(Service)
        .filter(Service.is_active.is_(True))
        .order_by(Service.display_order.asc(), Service.id.asc())
        .all()
    )
    return [
        {
            "id": s.id,
            "name": s.name,
            "slug": s.slug,
            "category": s.category,
            "short_description": s.short_description or "",
            "description": s.description or "",
            "icon_name": s.icon_name or "Camera",
            "cover_image_url": f"/api/public/media/{s.cover_image_path}" if s.cover_image_path else None,
            "display_order": s.display_order,
        }
        for s in items
    ]


@router.get("/portfolio/categories")
def list_public_portfolio_categories(db: Session = Depends(get_db)):
    cats = (
        db.query(PortfolioCategory)
        .filter(PortfolioCategory.is_active.is_(True))
        .order_by(PortfolioCategory.display_order.asc(), PortfolioCategory.id.asc())
        .all()
    )
    return [{"id": c.id, "name": c.name, "slug": c.slug, "display_order": c.display_order} for c in cats]


@router.get("/portfolio")
def list_public_portfolio(
    category: Optional[str] = Query(default=None),
    featured_only: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    q = db.query(PortfolioItem).filter(PortfolioItem.is_approved.is_(True))
    if category and category.lower() != "all":
        q = q.filter(PortfolioItem.category == category)
    if featured_only:
        q = q.filter(PortfolioItem.is_featured.is_(True))
    items = q.order_by(PortfolioItem.display_order.asc(), PortfolioItem.created_at.desc()).all()
    return [
        {
            "id": i.id,
            "title": i.title,
            "category": i.category,
            "location": i.location or "",
            "description": i.description or "",
            "image_url": f"/api/public/media/{i.image_path}",
            "thumbnail_url": f"/api/public/media/{i.thumbnail_path or i.image_path}",
            "is_featured": i.is_featured,
            "display_order": i.display_order,
            "created_at": i.created_at.isoformat() if i.created_at else None,
        }
        for i in items
    ]


@router.get("/videos")
def list_public_videos(
    featured_only: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    q = db.query(YouTubeVideo).filter(YouTubeVideo.is_published.is_(True))
    if featured_only:
        q = q.filter(YouTubeVideo.is_featured.is_(True))
    videos = q.order_by(YouTubeVideo.display_order.asc(), YouTubeVideo.created_at.desc()).all()
    return [
        {
            "id": v.id,
            "title": v.title,
            "description": v.description or "",
            "youtube_url": v.youtube_url,
            "youtube_video_id": v.youtube_video_id,
            "thumbnail_url": v.thumbnail_url or f"https://img.youtube.com/vi/{v.youtube_video_id}/hqdefault.jpg",
            "category": v.category or "General",
            "is_featured": v.is_featured,
            "display_order": v.display_order,
        }
        for v in videos
    ]


@router.get("/testimonials")
def list_public_testimonials(db: Session = Depends(get_db)):
    rows = (
        db.query(Testimonial)
        .filter(Testimonial.is_published.is_(True))
        .order_by(Testimonial.display_order.asc(), Testimonial.created_at.desc())
        .all()
    )
    return [
        {
            "id": t.id,
            "client_name": t.client_name,
            "event_type": t.event_type or "",
            "location": t.location or "",
            "quote": t.quote,
            "rating": t.rating,
        }
        for t in rows
    ]


@router.post("/contact")
def submit_contact_form(payload: ContactFormRequest, db: Session = Depends(get_db)):
    msg = ContactMessage(
        full_name=payload.full_name.strip(),
        phone=payload.phone.strip(),
        email=payload.email.strip(),
        event_type=payload.event_type.strip(),
        event_date=(payload.event_date or "").strip(),
        event_location=payload.event_location.strip(),
        message=payload.message.strip(),
        whatsapp_sent=True,
        status="new",
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)

    whatsapp_text = (
        f"Hello Vivah Photos Bharuch,\n\n"
        f"New Photography Inquiry:\n"
        f"Full Name: {msg.full_name}\n"
        f"Phone Number: {msg.phone}\n"
        f"Email: {msg.email}\n"
        f"Event Type: {msg.event_type}\n"
        f"Event Date: {msg.event_date or 'Not specified'}\n"
        f"Event Location: {msg.event_location}\n"
        f"Message: {msg.message}"
    )
    whatsapp_url = f"https://wa.me/{OFFICIAL_WHATSAPP_NUMBER}?text={quote(whatsapp_text, safe='')}"

    return {
        "id": msg.id,
        "message": "Inquiry recorded. Opening WhatsApp so you can send it directly to Vivah Photos Bharuch.",
        "whatsapp_url": whatsapp_url,
    }


@router.get("/media/{file_path:path}")
def serve_public_media(file_path: str):
    """Serves ONLY public portfolio and website assets. Never exposes private client media."""
    normalized = file_path.replace("\\", "/").lstrip("/")
    if not (normalized.startswith("portfolio/") or normalized.startswith("website/")):
        raise HTTPException(status_code=403, detail="Access denied to private media.")
    abs_path = resolve_storage_path(normalized)
    if not abs_path.exists() or not abs_path.is_file():
        raise HTTPException(status_code=404, detail="Media file not found.")
    return FileResponse(abs_path)
