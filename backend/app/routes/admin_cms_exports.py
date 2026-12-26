from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, joinedload

from app.config.database import get_db
from app.middleware.auth import log_audit, require_admin
from app.models.models import (
    Album,
    AuditLog,
    Booking,
    Client,
    ContactMessage,
    EventAssignment,
    MediaFile,
    Payment,
    PhotoSelection,
    PortfolioCategory,
    PortfolioItem,
    Service,
    SiteSetting,
    Testimonial,
    User,
    YouTubeVideo,
)
from app.services.auth_service import hash_password
from app.services.excel_service import build_excel_workbook
from app.services.media_service import delete_storage_file, save_public_image
from app.utils.helpers import extract_youtube_video_id, slugify, youtube_thumbnail_url

router = APIRouter(prefix="/api/admin", tags=["Admin - CMS, Audit & Excel Exports"])


# ---------------------------------------------------------------------------
# SERVICES CMS
# ---------------------------------------------------------------------------
class ServiceInput(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    category: str = "Photography"
    short_description: Optional[str] = ""
    description: Optional[str] = ""
    icon_name: Optional[str] = "Camera"
    display_order: int = 0
    is_active: bool = True


@router.get("/cms/services")
def admin_list_services(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    items = db.query(Service).order_by(Service.display_order.asc(), Service.id.asc()).all()
    return [
        {
            "id": s.id,
            "name": s.name,
            "slug": s.slug,
            "category": s.category,
            "short_description": s.short_description or "",
            "description": s.description or "",
            "icon_name": s.icon_name or "Camera",
            "display_order": s.display_order,
            "is_active": s.is_active,
        }
        for s in items
    ]


@router.post("/cms/services")
def admin_create_service(payload: ServiceInput, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    if db.query(Service).filter(Service.name == payload.name.strip()).first():
        raise HTTPException(status_code=409, detail="Service with this name already exists.")
    s = Service(
        name=payload.name.strip(),
        slug=slugify(payload.name),
        category=payload.category,
        short_description=payload.short_description,
        description=payload.description or payload.short_description,
        icon_name=payload.icon_name or "Camera",
        display_order=payload.display_order,
        is_active=payload.is_active,
    )
    db.add(s)
    db.commit()
    db.refresh(s)
    return {"id": s.id, "name": s.name}


@router.put("/cms/services/{service_id}")
def admin_update_service(
    service_id: int,
    payload: ServiceInput,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    s = db.query(Service).filter(Service.id == service_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Service not found.")
    s.name = payload.name.strip()
    s.slug = slugify(payload.name)
    s.category = payload.category
    s.short_description = payload.short_description
    s.description = payload.description
    s.icon_name = payload.icon_name or "Camera"
    s.display_order = payload.display_order
    s.is_active = payload.is_active
    db.commit()
    return {"message": "Service updated."}


@router.delete("/cms/services/{service_id}")
def admin_delete_service(service_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    s = db.query(Service).filter(Service.id == service_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Service not found.")
    db.delete(s)
    db.commit()
    return {"message": "Service deleted."}


# ---------------------------------------------------------------------------
# PORTFOLIO CMS
# ---------------------------------------------------------------------------
class CategoryInput(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    display_order: int = 0
    is_active: bool = True


class PortfolioUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    location: Optional[str] = None
    description: Optional[str] = None
    is_featured: Optional[bool] = None
    is_approved: Optional[bool] = None
    display_order: Optional[int] = None


@router.get("/cms/portfolio/categories")
def admin_list_categories(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    cats = db.query(PortfolioCategory).order_by(PortfolioCategory.display_order.asc(), PortfolioCategory.id.asc()).all()
    return [{"id": c.id, "name": c.name, "slug": c.slug, "display_order": c.display_order, "is_active": c.is_active} for c in cats]


@router.post("/cms/portfolio/categories")
def admin_create_category(payload: CategoryInput, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    if db.query(PortfolioCategory).filter(PortfolioCategory.name == payload.name.strip()).first():
        raise HTTPException(status_code=409, detail="Category already exists.")
    cat = PortfolioCategory(name=payload.name.strip(), slug=slugify(payload.name), display_order=payload.display_order, is_active=payload.is_active)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return {"id": cat.id, "name": cat.name}


@router.delete("/cms/portfolio/categories/{cat_id}")
def admin_delete_category(cat_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    cat = db.query(PortfolioCategory).filter(PortfolioCategory.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found.")
    db.delete(cat)
    db.commit()
    return {"message": "Category deleted."}


@router.get("/cms/portfolio")
def admin_list_portfolio(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    items = db.query(PortfolioItem).order_by(PortfolioItem.display_order.asc(), PortfolioItem.created_at.desc()).all()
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
            "is_approved": i.is_approved,
            "display_order": i.display_order,
        }
        for i in items
    ]


@router.post("/cms/portfolio")
async def admin_upload_portfolio_item(
    title: str = Form(...),
    category: str = Form(...),
    location: str = Form(default=""),
    description: str = Form(default=""),
    is_featured: bool = Form(default=False),
    is_approved: bool = Form(default=True),
    display_order: int = Form(default=0),
    file: UploadFile = File(...),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    saved = await save_public_image(file, area="portfolio", category=category)
    item = PortfolioItem(
        title=title.strip(),
        category=category.strip(),
        location=location.strip(),
        description=description.strip(),
        image_path=saved["image_path"],
        thumbnail_path=saved["thumbnail_path"],
        is_featured=is_featured,
        is_approved=is_approved,
        display_order=display_order,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "title": item.title, "image_url": f"/api/public/media/{item.image_path}"}


@router.put("/cms/portfolio/{item_id}")
def admin_update_portfolio_item(
    item_id: int,
    payload: PortfolioUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    item = db.query(PortfolioItem).filter(PortfolioItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Portfolio item not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    db.commit()
    return {"message": "Portfolio item updated."}


@router.delete("/cms/portfolio/{item_id}")
def admin_delete_portfolio_item(item_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    item = db.query(PortfolioItem).filter(PortfolioItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Portfolio item not found.")
    delete_storage_file(item.image_path)
    delete_storage_file(item.thumbnail_path)
    db.delete(item)
    db.commit()
    return {"message": "Portfolio item deleted."}


# ---------------------------------------------------------------------------
# YOUTUBE VIDEOS CMS (No hardcoded videos!)
# ---------------------------------------------------------------------------
class YouTubeVideoInput(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    description: Optional[str] = ""
    youtube_url: str = Field(..., min_length=5, max_length=500)
    category: Optional[str] = "General"
    is_featured: bool = False
    is_published: bool = True
    display_order: int = 0


@router.get("/cms/videos")
def admin_list_videos(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    videos = db.query(YouTubeVideo).order_by(YouTubeVideo.display_order.asc(), YouTubeVideo.created_at.desc()).all()
    return [
        {
            "id": v.id,
            "title": v.title,
            "description": v.description or "",
            "youtube_url": v.youtube_url,
            "youtube_video_id": v.youtube_video_id,
            "thumbnail_url": v.thumbnail_url or youtube_thumbnail_url(v.youtube_video_id),
            "category": v.category or "General",
            "is_featured": v.is_featured,
            "is_published": v.is_published,
            "display_order": v.display_order,
        }
        for v in videos
    ]


@router.post("/cms/videos")
def admin_create_video(payload: YouTubeVideoInput, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    vid = extract_youtube_video_id(payload.youtube_url)
    if not vid:
        raise HTTPException(status_code=400, detail="Invalid YouTube URL. Please provide a valid YouTube watch, share, or Shorts link.")
    video = YouTubeVideo(
        title=payload.title.strip(),
        description=(payload.description or "").strip(),
        youtube_url=payload.youtube_url.strip(),
        youtube_video_id=vid,
        thumbnail_url=youtube_thumbnail_url(vid),
        category=(payload.category or "General").strip(),
        is_featured=payload.is_featured,
        is_published=payload.is_published,
        display_order=payload.display_order,
    )
    db.add(video)
    db.commit()
    db.refresh(video)
    return {"id": video.id, "youtube_video_id": vid, "thumbnail_url": video.thumbnail_url}


@router.put("/cms/videos/{video_id}")
def admin_update_video(
    video_id: int,
    payload: YouTubeVideoInput,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    video = db.query(YouTubeVideo).filter(YouTubeVideo.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found.")
    vid = extract_youtube_video_id(payload.youtube_url)
    if not vid:
        raise HTTPException(status_code=400, detail="Invalid YouTube URL.")
    video.title = payload.title.strip()
    video.description = (payload.description or "").strip()
    video.youtube_url = payload.youtube_url.strip()
    video.youtube_video_id = vid
    video.thumbnail_url = youtube_thumbnail_url(vid)
    video.category = (payload.category or "General").strip()
    video.is_featured = payload.is_featured
    video.is_published = payload.is_published
    video.display_order = payload.display_order
    db.commit()
    return {"message": "Video updated."}


@router.delete("/cms/videos/{video_id}")
def admin_delete_video(video_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    video = db.query(YouTubeVideo).filter(YouTubeVideo.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found.")
    db.delete(video)
    db.commit()
    return {"message": "Video deleted."}


# ---------------------------------------------------------------------------
# TESTIMONIALS CMS (Real testimonials added by Admin only)
# ---------------------------------------------------------------------------
class TestimonialInput(BaseModel):
    client_name: str = Field(..., min_length=2, max_length=255)
    event_type: Optional[str] = ""
    location: Optional[str] = ""
    quote: str = Field(..., min_length=5, max_length=2000)
    rating: Optional[int] = Field(default=5, ge=1, le=5)
    is_published: bool = True
    display_order: int = 0


@router.get("/cms/testimonials")
def admin_list_testimonials(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.query(Testimonial).order_by(Testimonial.display_order.asc(), Testimonial.created_at.desc()).all()
    return [
        {
            "id": t.id,
            "client_name": t.client_name,
            "event_type": t.event_type or "",
            "location": t.location or "",
            "quote": t.quote,
            "rating": t.rating,
            "is_published": t.is_published,
            "display_order": t.display_order,
        }
        for t in rows
    ]


@router.post("/cms/testimonials")
def admin_create_testimonial(payload: TestimonialInput, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    t = Testimonial(**payload.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    return {"id": t.id, "client_name": t.client_name}


@router.put("/cms/testimonials/{tid}")
def admin_update_testimonial(tid: int, payload: TestimonialInput, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    t = db.query(Testimonial).filter(Testimonial.id == tid).first()
    if not t:
        raise HTTPException(status_code=404, detail="Testimonial not found.")
    for k, v in payload.model_dump().items():
        setattr(t, k, v)
    db.commit()
    return {"message": "Testimonial updated."}


@router.delete("/cms/testimonials/{tid}")
def admin_delete_testimonial(tid: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    t = db.query(Testimonial).filter(Testimonial.id == tid).first()
    if not t:
        raise HTTPException(status_code=404, detail="Testimonial not found.")
    db.delete(t)
    db.commit()
    return {"message": "Testimonial deleted."}


# ---------------------------------------------------------------------------
# SITE SETTINGS & WEBSITE ASSETS (Banners, About Photo, Logo)
# ---------------------------------------------------------------------------
@router.get("/cms/settings")
def admin_get_settings(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    return {r.setting_key: r.setting_value or "" for r in db.query(SiteSetting).all()}


@router.put("/cms/settings")
def admin_update_settings(
    payload: dict[str, str],
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    for key, value in payload.items():
        row = db.query(SiteSetting).filter(SiteSetting.setting_key == key).first()
        if row:
            row.setting_value = value
        else:
            db.add(SiteSetting(setting_key=key, setting_value=value, setting_type="text"))
    db.commit()
    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "update_site_settings", "site_settings", None, f"Updated {len(payload)} keys", ip)
    return {"message": "Website settings saved."}


@router.post("/cms/upload-asset/{area}")
async def admin_upload_site_asset(
    area: str,
    file: UploadFile = File(...),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if area not in ("banners", "about", "logo"):
        raise HTTPException(status_code=400, detail="Asset area must be banners, about, or logo.")
    saved = await save_public_image(file, area=area)
    url = f"/api/public/media/{saved['image_path']}"
    key_map = {"banners": "hero_banner_url", "about": "about_image_url", "logo": "logo_url"}
    setting_key = key_map[area]
    row = db.query(SiteSetting).filter(SiteSetting.setting_key == setting_key).first()
    if row:
        row.setting_value = url
    else:
        db.add(SiteSetting(setting_key=setting_key, setting_value=url, setting_type="image"))
    db.commit()
    return {"url": url, "setting_key": setting_key}


# ---------------------------------------------------------------------------
# ADMIN ACCOUNTS MANAGEMENT (Authorized Admins Only)
# ---------------------------------------------------------------------------
class AdminAccountCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=255)
    email: str = Field(..., min_length=3, max_length=255)
    phone: Optional[str] = None
    password: str = Field(..., min_length=8, max_length=128)


class AdminAccountPasswordReset(BaseModel):
    new_password: str = Field(..., min_length=8, max_length=128)


class AdminAccountUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=255)
    phone: Optional[str] = None
    is_active: Optional[bool] = None


@router.get("/admins")
def list_admin_accounts(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.query(User).filter(User.role == "admin").order_by(User.created_at.asc()).all()
    return [
        {
            "id": u.id,
            "full_name": u.full_name,
            "email": u.email,
            "phone": u.phone or "",
            "is_active": u.is_active,
            "last_login_at": u.last_login_at.isoformat() if u.last_login_at else None,
            "created_at": u.created_at.isoformat() if u.created_at else None,
            "is_self": u.id == admin.id,
        }
        for u in rows
    ]


@router.post("/admins")
def create_admin_account(
    payload: AdminAccountCreate,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    email = payload.email.strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    new_admin = User(
        email=email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        phone=(payload.phone or "").strip() or None,
        role="admin",
        is_active=True,
    )
    db.add(new_admin)
    db.commit()
    db.refresh(new_admin)

    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "create_admin", "user", new_admin.id, f"Registered admin {email}", ip)
    return {
        "id": new_admin.id,
        "full_name": new_admin.full_name,
        "email": new_admin.email,
        "phone": new_admin.phone or "",
        "is_active": new_admin.is_active,
    }


@router.put("/admins/{user_id}")
def update_admin_account(
    user_id: int,
    payload: AdminAccountUpdate,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = db.query(User).filter(User.id == user_id, User.role == "admin").first()
    if not target:
        raise HTTPException(status_code=404, detail="Admin account not found.")
    data = payload.model_dump(exclude_unset=True)
    if target.id == admin.id and data.get("is_active") is False:
        raise HTTPException(status_code=400, detail="You cannot deactivate your own active admin account.")
    for k, v in data.items():
        setattr(target, k, v)
    db.commit()

    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "update_admin", "user", target.id, f"Updated admin {target.email}", ip)
    return {"message": "Admin account updated."}


@router.post("/admins/{user_id}/reset-password")
def reset_admin_password(
    user_id: int,
    payload: AdminAccountPasswordReset,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = db.query(User).filter(User.id == user_id, User.role == "admin").first()
    if not target:
        raise HTTPException(status_code=404, detail="Admin account not found.")
    target.password_hash = hash_password(payload.new_password)
    db.commit()

    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "reset_admin_password", "user", target.id, f"Reset password for {target.email}", ip)
    return {"message": f"Password updated for {target.email}."}


# ---------------------------------------------------------------------------
# CONTACT MESSAGES & AUDIT LOGS
# ---------------------------------------------------------------------------
@router.get("/contact-messages")
def admin_list_contact_messages(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.query(ContactMessage).order_by(ContactMessage.created_at.desc()).all()
    return [
        {
            "id": m.id,
            "full_name": m.full_name,
            "phone": m.phone,
            "email": m.email or "",
            "event_type": m.event_type or "",
            "event_date": m.event_date or "",
            "event_location": m.event_location or "",
            "message": m.message,
            "status": m.status,
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in rows
    ]


@router.put("/contact-messages/{msg_id}/status")
def admin_update_message_status(
    msg_id: int,
    status: str = Query(...),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    m = db.query(ContactMessage).filter(ContactMessage.id == msg_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Message not found.")
    m.status = status
    db.commit()
    return {"message": "Status updated."}


@router.get("/audit-logs")
def admin_list_audit_logs(limit: int = Query(default=100, le=500), admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return [
        {
            "id": a.id,
            "user_email": a.user_email or "",
            "action": a.action,
            "entity_type": a.entity_type or "",
            "entity_id": a.entity_id or "",
            "details": a.details or "",
            "ip_address": a.ip_address or "",
            "created_at": a.created_at.isoformat() if a.created_at else None,
        }
        for a in rows
    ]


# ---------------------------------------------------------------------------
# EXCEL EXPORTS (.xlsx via openpyxl)
# ---------------------------------------------------------------------------
@router.get("/exports/{report_type}")
def export_excel_report(
    report_type: str,
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    album_id: Optional[int] = Query(default=None),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    subtitle = f"Generated on {date.today().isoformat()}"
    if date_from or date_to:
        subtitle += f" | Filter: {date_from or 'Start'} to {date_to or 'Present'}"

    if report_type in ("all_bookings", "monthly_bookings", "event_details", "event_calendar"):
        q = db.query(Booking).options(
            joinedload(Booking.client),
            joinedload(Booking.services),
            joinedload(Booking.assignments).joinedload(EventAssignment.team_member),
        )
        if date_from:
            q = q.filter(Booking.event_date >= date_from)
        if date_to:
            q = q.filter(Booking.event_date <= date_to)
        rows_db = q.order_by(Booking.event_date.asc()).all()
        title_map = {
            "all_bookings": "All Bookings",
            "monthly_bookings": "Monthly Bookings",
            "event_details": "Event Details",
            "event_calendar": "Event Calendar",
        }
        headers = [
            "Booking ID", "Client Name", "Phone", "Email", "Event Type",
            "Event Date", "Time", "Location", "Selected Services",
            "Assigned Team", "Total Amount", "Advance", "Paid", "Remaining",
            "Payment Status", "Booking Status", "Notes",
        ]
        rows = [
            [
                b.booking_code,
                b.client.full_name if b.client else "",
                b.client.phone if b.client else "",
                b.client.email if b.client else "",
                b.event_type,
                str(b.event_date),
                b.event_time or "",
                b.event_location,
                ", ".join(s.service_name for s in b.services),
                ", ".join(a.team_member.full_name for a in b.assignments if a.team_member),
                float(b.total_amount or 0),
                float(b.advance_amount or 0),
                float(b.paid_amount or 0),
                float(b.remaining_amount or 0),
                b.payment_status,
                b.booking_status,
                b.special_instructions or "",
            ]
            for b in rows_db
        ]
        stream = build_excel_workbook(title_map[report_type], subtitle, headers, rows)

    elif report_type == "client_details":
        rows_db = db.query(Client).order_by(Client.created_at.desc()).all()
        headers = ["Client Code", "Full Name", "Email", "Phone", "Alternate Phone", "City", "Country", "Address", "Status", "Notes"]
        rows = [
            [c.client_code, c.full_name, c.email, c.phone, c.alternate_phone or "", c.city or "", c.country or "", c.address or "", "Active" if c.is_active else "Inactive", c.notes or ""]
            for c in rows_db
        ]
        stream = build_excel_workbook("Client Details", subtitle, headers, rows)

    elif report_type == "payment_reports":
        q = db.query(Payment).options(joinedload(Payment.booking), joinedload(Payment.client))
        if date_from:
            q = q.filter(Payment.payment_date >= date_from)
        if date_to:
            q = q.filter(Payment.payment_date <= date_to)
        rows_db = q.order_by(Payment.payment_date.desc()).all()
        headers = ["Payment ID", "Booking ID", "Client Name", "Amount", "Type", "Method", "Payment Date", "Reference", "Status", "Notes"]
        rows = [
            [p.id, p.booking.booking_code if p.booking else "", p.client.full_name if p.client else "", float(p.amount or 0), p.payment_type, p.payment_method, str(p.payment_date), p.transaction_reference or "", p.payment_status, p.notes or ""]
            for p in rows_db
        ]
        stream = build_excel_workbook("Payment Reports", subtitle, headers, rows)

    elif report_type == "outstanding_payments":
        rows_db = (
            db.query(Booking)
            .options(joinedload(Booking.client))
            .filter(Booking.remaining_amount > 0, Booking.booking_status != "cancelled")
            .order_by(Booking.event_date.asc())
            .all()
        )
        headers = ["Booking ID", "Client Name", "Phone", "Event Type", "Event Date", "Total Amount", "Paid Amount", "Remaining Balance", "Payment Status"]
        rows = [
            [b.booking_code, b.client.full_name if b.client else "", b.client.phone if b.client else "", b.event_type, str(b.event_date), float(b.total_amount or 0), float(b.paid_amount or 0), float(b.remaining_amount or 0), b.payment_status]
            for b in rows_db
        ]
        stream = build_excel_workbook("Outstanding Payments", subtitle, headers, rows)

    elif report_type == "team_assignments":
        q = db.query(EventAssignment).options(joinedload(EventAssignment.team_member), joinedload(EventAssignment.booking).joinedload(Booking.client))
        if date_from:
            q = q.filter(EventAssignment.assigned_date >= date_from)
        if date_to:
            q = q.filter(EventAssignment.assigned_date <= date_to)
        rows_db = q.order_by(EventAssignment.assigned_date.desc()).all()
        headers = ["Assigned Date", "Team Member", "Role", "Booking ID", "Client Name", "Event Type", "Location", "Responsibilities"]
        rows = [
            [str(a.assigned_date), a.team_member.full_name if a.team_member else "", a.assigned_role or "", a.booking.booking_code if a.booking else "", a.booking.client.full_name if a.booking and a.booking.client else "", a.booking.event_type if a.booking else "", a.booking.event_location if a.booking else "", a.responsibilities or ""]
            for a in rows_db
        ]
        stream = build_excel_workbook("Team Assignments", subtitle, headers, rows)

    elif report_type == "album_selections":
        q = db.query(PhotoSelection).options(joinedload(PhotoSelection.media_file))
        if album_id:
            q = q.filter(PhotoSelection.album_id == album_id)
        rows_db = q.order_by(PhotoSelection.album_id.asc(), PhotoSelection.media_file_id.asc()).all()
        headers = ["Album ID", "Album Title", "Client Name", "Filename", "Selection Status", "Client Note", "Updated At"]
        rows = []
        for s in rows_db:
            album = db.query(Album).options(joinedload(Album.client)).filter(Album.id == s.album_id).first()
            rows.append([
                s.album_id,
                album.title if album else "",
                album.client.full_name if album and album.client else "",
                s.media_file.original_filename if s.media_file else "",
                s.status,
                s.client_note or "",
                s.updated_at.isoformat() if s.updated_at else "",
            ])
        stream = build_excel_workbook("Client Album Selection Report", subtitle, headers, rows)

    else:
        raise HTTPException(status_code=400, detail="Unsupported report type.")

    filename = f"vivah_photos_{report_type}_{date.today().isoformat()}.xlsx"
    return StreamingResponse(
        stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
