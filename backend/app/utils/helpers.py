import re
import secrets
from datetime import date, datetime
from decimal import Decimal
from typing import Optional
from urllib.parse import parse_qs, urlparse

from sqlalchemy.orm import Session

from app.models.models import Booking, EventAssignment, Payment


def slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def folder_slug(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", value.lower()).strip("_") or "other"


def safe_filename(filename: str) -> str:
    name = filename.replace("\\", "/").split("/")[-1]
    name = re.sub(r"[^A-Za-z0-9._-]", "_", name)
    return name[:180] or "file"


def generate_booking_code(db: Session, event_date: Optional[date] = None) -> str:
    d = event_date or date.today()
    prefix = f"VPB-{d.strftime('%Y%m%d')}"
    for _ in range(20):
        suffix = secrets.token_hex(2).upper()
        code = f"{prefix}-{suffix}"
        if not db.query(Booking).filter(Booking.booking_code == code).first():
            return code
    return f"{prefix}-{secrets.token_hex(4).upper()}"


def generate_client_code(db: Session) -> str:
    from app.models.models import Client
    prefix = f"CLT-{datetime.now().strftime('%y%m')}"
    for _ in range(20):
        code = f"{prefix}-{secrets.token_hex(2).upper()}"
        if not db.query(Client).filter(Client.client_code == code).first():
            return code
    return f"{prefix}-{secrets.token_hex(4).upper()}"


def extract_youtube_video_id(url: str) -> Optional[str]:
    if not url:
        return None
    cleaned = url.strip()
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", cleaned):
        return cleaned

    parsed = urlparse(cleaned)
    host = (parsed.hostname or "").lower()

    if host in ("youtu.be", "www.youtu.be"):
        vid = parsed.path.lstrip("/").split("/")[0]
        return vid if re.fullmatch(r"[A-Za-z0-9_-]{11}", vid) else None

    if "youtube.com" in host or "youtube-nocookie.com" in host:
        qs = parse_qs(parsed.query)
        if "v" in qs and qs["v"]:
            vid = qs["v"][0]
            return vid if re.fullmatch(r"[A-Za-z0-9_-]{11}", vid) else None
        parts = [p for p in parsed.path.split("/") if p]
        for marker in ("embed", "shorts", "live", "v"):
            if marker in parts:
                idx = parts.index(marker)
                if idx + 1 < len(parts):
                    vid = parts[idx + 1]
                    return vid if re.fullmatch(r"[A-Za-z0-9_-]{11}", vid) else None
    return None


def youtube_thumbnail_url(video_id: str) -> str:
    return f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg"


def recalculate_booking_financials(db: Session, booking: Booking) -> Booking:
    payments = (
        db.query(Payment)
        .filter(Payment.booking_id == booking.id, Payment.payment_status != "pending")
        .all()
    )
    paid = Decimal("0.00")
    advance = Decimal("0.00")
    for p in payments:
        amt = Decimal(str(p.amount or 0))
        if p.payment_type == "refund" or p.payment_status == "refunded":
            paid -= amt
        else:
            paid += amt
            if p.payment_type == "advance":
                advance += amt

    if paid < Decimal("0.00"):
        paid = Decimal("0.00")

    total = Decimal(str(booking.total_amount or 0))
    remaining = max(total - paid, Decimal("0.00"))

    booking.paid_amount = paid
    if advance > Decimal("0.00"):
        booking.advance_amount = advance
    elif paid == Decimal("0.00") and booking.advance_amount and len(payments) > 0:
        booking.advance_amount = Decimal("0.00")
    booking.remaining_amount = remaining

    if total > Decimal("0.00") and paid >= total:
        booking.payment_status = "paid"
    elif paid > Decimal("0.00"):
        booking.payment_status = "partial"
    else:
        booking.payment_status = "unpaid"

    db.commit()
    db.refresh(booking)
    return booking


def check_team_conflicts(
    db: Session,
    team_member_id: int,
    assigned_date: date,
    exclude_booking_id: Optional[int] = None,
) -> list[dict]:
    q = (
        db.query(EventAssignment)
        .join(Booking, EventAssignment.booking_id == Booking.id)
        .filter(
            EventAssignment.team_member_id == team_member_id,
            EventAssignment.assigned_date == assigned_date,
            Booking.booking_status != "cancelled",
        )
    )
    if exclude_booking_id is not None:
        q = q.filter(EventAssignment.booking_id != exclude_booking_id)

    conflicts = []
    for a in q.all():
        conflicts.append({
            "assignment_id": a.id,
            "booking_id": a.booking_id,
            "booking_code": a.booking.booking_code if a.booking else "",
            "event_type": a.booking.event_type if a.booking else "",
            "event_location": a.booking.event_location if a.booking else "",
            "assigned_date": str(a.assigned_date),
        })
    return conflicts
