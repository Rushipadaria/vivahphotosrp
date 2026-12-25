from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.config.database import get_db
from app.middleware.auth import log_audit, require_admin
from app.models.models import (
    Booking,
    BookingService,
    Client,
    Event,
    EventAssignment,
    Payment,
    Service,
    TeamMember,
    User,
)
from app.utils.helpers import (
    check_team_conflicts,
    generate_booking_code,
    recalculate_booking_financials,
)

router = APIRouter(prefix="/api/admin", tags=["Admin - Bookings, Calendar, Team & Payments"])


# ---------------------------------------------------------------------------
# SCHEMAS
# ---------------------------------------------------------------------------
class BookingServiceInput(BaseModel):
    service_id: Optional[int] = None
    service_name: str
    quantity: int = 1
    unit_price: float = 0.0


class BookingCreate(BaseModel):
    client_id: int
    event_type: str = Field(..., min_length=2, max_length=150)
    event_date: date
    event_time: Optional[str] = None
    end_date: Optional[date] = None
    event_location: str = Field(..., min_length=2, max_length=500)
    total_amount: float = Field(default=0.0, ge=0)
    advance_amount: float = Field(default=0.0, ge=0)
    advance_payment_method: Optional[str] = "upi"
    special_instructions: Optional[str] = None
    booking_status: str = "pending"
    services: list[BookingServiceInput] = []
    assigned_team_member_ids: list[int] = []


class BookingUpdate(BaseModel):
    client_id: Optional[int] = None
    event_type: Optional[str] = None
    event_date: Optional[date] = None
    event_time: Optional[str] = None
    end_date: Optional[date] = None
    event_location: Optional[str] = None
    total_amount: Optional[float] = Field(default=None, ge=0)
    advance_amount: Optional[float] = Field(default=None, ge=0)
    booking_status: Optional[str] = None
    special_instructions: Optional[str] = None
    services: Optional[list[BookingServiceInput]] = None


class EventCreate(BaseModel):
    booking_id: int
    title: str
    event_date: date
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    location: Optional[str] = None
    status: str = "upcoming"
    notes: Optional[str] = None


class TeamMemberCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=255)
    role: str = Field(..., min_length=2, max_length=120)
    phone: Optional[str] = None
    email: Optional[str] = None
    specialization: Optional[str] = None
    is_active: bool = True


class TeamMemberUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    specialization: Optional[str] = None
    is_active: Optional[bool] = None


class AssignmentCreate(BaseModel):
    booking_id: int
    event_id: Optional[int] = None
    team_member_id: int
    assigned_role: Optional[str] = None
    responsibilities: Optional[str] = None
    assigned_date: Optional[date] = None


class PaymentCreate(BaseModel):
    booking_id: int
    amount: float = Field(..., gt=0)
    payment_type: str = "partial"  # advance | partial | final | refund
    payment_method: str = "upi"  # cash | upi | bank_transfer | other
    payment_date: date
    transaction_reference: Optional[str] = None
    payment_status: str = "completed"
    notes: Optional[str] = None


class PaymentUpdate(BaseModel):
    amount: Optional[float] = Field(default=None, gt=0)
    payment_type: Optional[str] = None
    payment_method: Optional[str] = None
    payment_date: Optional[date] = None
    transaction_reference: Optional[str] = None
    payment_status: Optional[str] = None
    notes: Optional[str] = None


def _serialize_booking(b: Booking) -> dict:
    return {
        "id": b.id,
        "booking_code": b.booking_code,
        "client_id": b.client_id,
        "client_name": b.client.full_name if b.client else "",
        "client_phone": b.client.phone if b.client else "",
        "client_email": b.client.email if b.client else "",
        "event_type": b.event_type,
        "event_date": str(b.event_date),
        "event_time": b.event_time or "",
        "end_date": str(b.end_date) if b.end_date else None,
        "event_location": b.event_location,
        "total_amount": float(b.total_amount or 0),
        "advance_amount": float(b.advance_amount or 0),
        "paid_amount": float(b.paid_amount or 0),
        "remaining_amount": float(b.remaining_amount or 0),
        "payment_status": b.payment_status,
        "booking_status": b.booking_status,
        "special_instructions": b.special_instructions or "",
        "services": [
            {
                "id": bs.id,
                "service_id": bs.service_id,
                "service_name": bs.service_name,
                "quantity": bs.quantity,
                "unit_price": float(bs.unit_price or 0),
            }
            for bs in b.services
        ],
        "assignments": [
            {
                "id": a.id,
                "team_member_id": a.team_member_id,
                "team_member_name": a.team_member.full_name if a.team_member else "",
                "team_member_role": a.team_member.role if a.team_member else "",
                "assigned_role": a.assigned_role or (a.team_member.role if a.team_member else ""),
                "responsibilities": a.responsibilities or "",
                "assigned_date": str(a.assigned_date),
            }
            for a in b.assignments
        ],
        "created_at": b.created_at.isoformat() if b.created_at else None,
        "updated_at": b.updated_at.isoformat() if b.updated_at else None,
    }


# ---------------------------------------------------------------------------
# DASHBOARD OVERVIEW (Real database metrics only)
# ---------------------------------------------------------------------------
@router.get("/dashboard/overview")
def get_dashboard_overview(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    today = date.today()
    total_bookings = db.query(Booking).count()
    upcoming_events = (
        db.query(Booking)
        .filter(
            Booking.event_date >= today,
            Booking.booking_status.in_(["pending", "confirmed", "in_progress"]),
        )
        .count()
    )
    completed_events = db.query(Booking).filter(Booking.booking_status == "completed").count()
    total_clients = db.query(Client).filter(Client.is_active.is_(True)).count()

    total_revenue = float(
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .filter(Payment.payment_status == "completed", Payment.payment_type != "refund")
        .scalar()
        or 0
    )
    total_refunds = float(
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .filter(or_(Payment.payment_type == "refund", Payment.payment_status == "refunded"))
        .scalar()
        or 0
    )
    net_revenue = max(total_revenue - total_refunds, 0.0)

    pending_payments = float(
        db.query(func.coalesce(func.sum(Booking.remaining_amount), 0))
        .filter(Booking.booking_status != "cancelled")
        .scalar()
        or 0
    )

    recent_bookings = (
        db.query(Booking)
        .options(joinedload(Booking.client), joinedload(Booking.services), joinedload(Booking.assignments).joinedload(EventAssignment.team_member))
        .order_by(Booking.created_at.desc())
        .limit(8)
        .all()
    )
    upcoming_list = (
        db.query(Booking)
        .options(joinedload(Booking.client), joinedload(Booking.services), joinedload(Booking.assignments).joinedload(EventAssignment.team_member))
        .filter(Booking.event_date >= today, Booking.booking_status != "cancelled")
        .order_by(Booking.event_date.asc())
        .limit(10)
        .all()
    )

    return {
        "stats": {
            "total_bookings": total_bookings,
            "upcoming_events": upcoming_events,
            "completed_events": completed_events,
            "pending_payments": round(pending_payments, 2),
            "total_clients": total_clients,
            "total_revenue": round(net_revenue, 2),
        },
        "recent_bookings": [_serialize_booking(b) for b in recent_bookings],
        "upcoming_calendar": [_serialize_booking(b) for b in upcoming_list],
    }


# ---------------------------------------------------------------------------
# BOOKINGS CRUD
# ---------------------------------------------------------------------------
@router.get("/bookings")
def list_bookings(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    event_type: Optional[str] = Query(default=None),
    client_id: Optional[int] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = (
        db.query(Booking)
        .join(Client, Booking.client_id == Client.id)
        .options(
            joinedload(Booking.client),
            joinedload(Booking.services),
            joinedload(Booking.assignments).joinedload(EventAssignment.team_member),
        )
    )
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(
            or_(
                Booking.booking_code.ilike(like),
                Booking.event_type.ilike(like),
                Booking.event_location.ilike(like),
                Client.full_name.ilike(like),
                Client.phone.ilike(like),
            )
        )
    if status and status != "all":
        q = q.filter(Booking.booking_status == status)
    if event_type and event_type != "all":
        q = q.filter(Booking.event_type == event_type)
    if client_id:
        q = q.filter(Booking.client_id == client_id)
    if date_from:
        q = q.filter(Booking.event_date >= date_from)
    if date_to:
        q = q.filter(Booking.event_date <= date_to)

    bookings = q.order_by(Booking.event_date.desc(), Booking.id.desc()).all()
    return [_serialize_booking(b) for b in bookings]


@router.post("/bookings")
def create_booking(
    payload: BookingCreate,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    client = db.query(Client).filter(Client.id == payload.client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found.")

    total = Decimal(str(payload.total_amount))
    advance = Decimal(str(payload.advance_amount))

    booking = Booking(
        booking_code=generate_booking_code(db, payload.event_date),
        client_id=client.id,
        event_type=payload.event_type.strip(),
        event_date=payload.event_date,
        event_time=payload.event_time,
        end_date=payload.end_date,
        event_location=payload.event_location.strip(),
        total_amount=total,
        advance_amount=advance,
        paid_amount=Decimal("0.00"),
        remaining_amount=total,
        payment_status="unpaid",
        booking_status=payload.booking_status,
        special_instructions=payload.special_instructions,
    )
    db.add(booking)
    db.flush()

    for s in payload.services:
        svc_name = s.service_name
        if s.service_id and not svc_name:
            found = db.query(Service).filter(Service.id == s.service_id).first()
            svc_name = found.name if found else "Photography Service"
        db.add(
            BookingService(
                booking_id=booking.id,
                service_id=s.service_id,
                service_name=svc_name,
                quantity=s.quantity,
                unit_price=Decimal(str(s.unit_price)),
            )
        )

    # Create primary event row
    ev = Event(
        booking_id=booking.id,
        client_id=client.id,
        title=f"{booking.event_type} - {client.full_name}",
        event_date=booking.event_date,
        start_time=booking.event_time,
        location=booking.event_location,
        status="completed" if booking.booking_status == "completed" else ("cancelled" if booking.booking_status == "cancelled" else "upcoming"),
    )
    db.add(ev)
    db.flush()

    # Check team assignment conflicts
    warnings = []
    for member_id in payload.assigned_team_member_ids:
        member = db.query(TeamMember).filter(TeamMember.id == member_id).first()
        if not member:
            continue
        conflicts = check_team_conflicts(db, member.id, booking.event_date, exclude_booking_id=booking.id)
        if conflicts:
            warnings.append(f"{member.full_name} is already assigned on {booking.event_date} ({conflicts[0]['booking_code']}).")
        db.add(
            EventAssignment(
                booking_id=booking.id,
                event_id=ev.id,
                team_member_id=member.id,
                assigned_role=member.role,
                assigned_date=booking.event_date,
            )
        )

    # Record initial advance payment if > 0
    if advance > Decimal("0.00"):
        db.add(
            Payment(
                booking_id=booking.id,
                client_id=client.id,
                amount=advance,
                payment_type="advance",
                payment_method=payload.advance_payment_method or "upi",
                payment_date=date.today(),
                payment_status="completed",
                notes="Initial advance payment recorded at booking creation.",
                recorded_by_user_id=admin.id,
            )
        )

    db.commit()
    recalculate_booking_financials(db, booking)

    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "create_booking", "booking", booking.id, f"Created {booking.booking_code} for {client.full_name}", ip)

    booking = (
        db.query(Booking)
        .options(
            joinedload(Booking.client),
            joinedload(Booking.services),
            joinedload(Booking.assignments).joinedload(EventAssignment.team_member),
        )
        .filter(Booking.id == booking.id)
        .first()
    )
    result = _serialize_booking(booking)
    result["warnings"] = warnings
    return result


@router.get("/bookings/{booking_id}")
def get_booking(booking_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    b = (
        db.query(Booking)
        .options(
            joinedload(Booking.client),
            joinedload(Booking.services),
            joinedload(Booking.assignments).joinedload(EventAssignment.team_member),
        )
        .filter(Booking.id == booking_id)
        .first()
    )
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    return _serialize_booking(b)


@router.put("/bookings/{booking_id}")
def update_booking(
    booking_id: int,
    payload: BookingUpdate,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")

    data = payload.model_dump(exclude_unset=True)
    services_input = data.pop("services", None)
    for field, val in data.items():
        if field in ("total_amount", "advance_amount") and val is not None:
            setattr(booking, field, Decimal(str(val)))
        else:
            setattr(booking, field, val)

    if services_input is not None:
        db.query(BookingService).filter(BookingService.booking_id == booking.id).delete()
        for s in services_input:
            db.add(
                BookingService(
                    booking_id=booking.id,
                    service_id=s.get("service_id"),
                    service_name=s["service_name"],
                    quantity=s.get("quantity", 1),
                    unit_price=Decimal(str(s.get("unit_price", 0))),
                )
            )

    db.commit()
    recalculate_booking_financials(db, booking)

    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "update_booking", "booking", booking.id, f"Updated {booking.booking_code}", ip)

    booking = (
        db.query(Booking)
        .options(
            joinedload(Booking.client),
            joinedload(Booking.services),
            joinedload(Booking.assignments).joinedload(EventAssignment.team_member),
        )
        .filter(Booking.id == booking.id)
        .first()
    )
    return _serialize_booking(booking)


@router.delete("/bookings/{booking_id}")
def delete_booking(
    booking_id: int,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    has_payments = db.query(Payment).filter(Payment.booking_id == booking.id).count() > 0
    if has_payments:
        # Preserve financial history by cancelling instead of hard delete
        booking.booking_status = "cancelled"
        db.commit()
        return {"message": "Booking has payment history and was marked as cancelled to preserve financial records."}

    code = booking.booking_code
    db.delete(booking)
    db.commit()
    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "delete_booking", "booking", booking_id, f"Deleted booking {code}", ip)
    return {"message": f"Booking {code} deleted."}


# ---------------------------------------------------------------------------
# CALENDAR
# ---------------------------------------------------------------------------
@router.get("/calendar")
def get_calendar_events(
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = db.query(Booking).options(
        joinedload(Booking.client),
        joinedload(Booking.assignments).joinedload(EventAssignment.team_member),
    )
    if date_from:
        q = q.filter(Booking.event_date >= date_from)
    if date_to:
        q = q.filter(Booking.event_date <= date_to)
    bookings = q.order_by(Booking.event_date.asc()).all()
    return [
        {
            "id": b.id,
            "booking_code": b.booking_code,
            "title": f"{b.event_type} — {b.client.full_name if b.client else ''}",
            "client_name": b.client.full_name if b.client else "",
            "client_phone": b.client.phone if b.client else "",
            "event_type": b.event_type,
            "event_date": str(b.event_date),
            "event_time": b.event_time or "",
            "end_date": str(b.end_date) if b.end_date else None,
            "event_location": b.event_location,
            "booking_status": b.booking_status,
            "payment_status": b.payment_status,
            "total_amount": float(b.total_amount or 0),
            "remaining_amount": float(b.remaining_amount or 0),
            "team_members": [
                {
                    "id": a.team_member_id,
                    "name": a.team_member.full_name if a.team_member else "",
                    "role": a.assigned_role or (a.team_member.role if a.team_member else ""),
                }
                for a in b.assignments
            ],
        }
        for b in bookings
    ]


# ---------------------------------------------------------------------------
# TEAM / STAFF MANAGEMENT & ASSIGNMENTS
# ---------------------------------------------------------------------------
@router.get("/team")
def list_team_members(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    members = db.query(TeamMember).order_by(TeamMember.is_active.desc(), TeamMember.full_name.asc()).all()
    result = []
    for m in members:
        assigns = (
            db.query(EventAssignment)
            .options(joinedload(EventAssignment.booking).joinedload(Booking.client))
            .filter(EventAssignment.team_member_id == m.id)
            .order_by(EventAssignment.assigned_date.desc())
            .all()
        )
        result.append({
            "id": m.id,
            "full_name": m.full_name,
            "role": m.role,
            "phone": m.phone or "",
            "email": m.email or "",
            "specialization": m.specialization or "",
            "is_active": m.is_active,
            "assignments_count": len(assigns),
            "assignments": [
                {
                    "id": a.id,
                    "booking_id": a.booking_id,
                    "booking_code": a.booking.booking_code if a.booking else "",
                    "event_type": a.booking.event_type if a.booking else "",
                    "client_name": a.booking.client.full_name if a.booking and a.booking.client else "",
                    "assigned_date": str(a.assigned_date),
                    "assigned_role": a.assigned_role or m.role,
                    "responsibilities": a.responsibilities or "",
                }
                for a in assigns[:10]
            ],
        })
    return result


@router.post("/team")
def create_team_member(
    payload: TeamMemberCreate,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    member = TeamMember(**payload.model_dump())
    db.add(member)
    db.commit()
    db.refresh(member)
    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "create_team_member", "team_member", member.id, f"Added {member.full_name} ({member.role})", ip)
    return {"id": member.id, "full_name": member.full_name, "role": member.role, "is_active": member.is_active}


@router.put("/team/{member_id}")
def update_team_member(
    member_id: int,
    payload: TeamMemberUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    member = db.query(TeamMember).filter(TeamMember.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(member, k, v)
    db.commit()
    return {"message": "Team member updated."}


@router.delete("/team/{member_id}")
def delete_team_member(member_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    member = db.query(TeamMember).filter(TeamMember.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found.")
    db.delete(member)
    db.commit()
    return {"message": "Team member removed."}


@router.post("/assignments")
def assign_team_member(
    payload: AssignmentCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == payload.booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    member = db.query(TeamMember).filter(TeamMember.id == payload.team_member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found.")

    assign_date = payload.assigned_date or booking.event_date
    conflicts = check_team_conflicts(db, member.id, assign_date, exclude_booking_id=booking.id)

    assignment = EventAssignment(
        booking_id=booking.id,
        event_id=payload.event_id,
        team_member_id=member.id,
        assigned_role=payload.assigned_role or member.role,
        responsibilities=payload.responsibilities,
        assigned_date=assign_date,
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)

    return {
        "id": assignment.id,
        "booking_id": booking.id,
        "team_member_id": member.id,
        "team_member_name": member.full_name,
        "assigned_date": str(assign_date),
        "conflicts": conflicts,
        "warning": (
            f"Double-booking warning: {member.full_name} is already assigned to "
            f"{conflicts[0]['booking_code']} ({conflicts[0]['event_type']}) on {assign_date}."
            if conflicts
            else None
        ),
    }


@router.delete("/assignments/{assignment_id}")
def remove_assignment(assignment_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    a = db.query(EventAssignment).filter(EventAssignment.id == assignment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assignment not found.")
    db.delete(a)
    db.commit()
    return {"message": "Assignment removed."}


# ---------------------------------------------------------------------------
# PAYMENTS MANAGEMENT
# ---------------------------------------------------------------------------
@router.get("/payments")
def list_payments(
    booking_id: Optional[int] = Query(default=None),
    client_id: Optional[int] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = db.query(Payment).options(joinedload(Payment.booking), joinedload(Payment.client))
    if booking_id:
        q = q.filter(Payment.booking_id == booking_id)
    if client_id:
        q = q.filter(Payment.client_id == client_id)
    if date_from:
        q = q.filter(Payment.payment_date >= date_from)
    if date_to:
        q = q.filter(Payment.payment_date <= date_to)
    rows = q.order_by(Payment.payment_date.desc(), Payment.id.desc()).all()
    return [
        {
            "id": p.id,
            "booking_id": p.booking_id,
            "booking_code": p.booking.booking_code if p.booking else "",
            "event_type": p.booking.event_type if p.booking else "",
            "total_amount": float(p.booking.total_amount or 0) if p.booking else 0,
            "advance_amount": float(p.booking.advance_amount or 0) if p.booking else 0,
            "paid_amount": float(p.booking.paid_amount or 0) if p.booking else 0,
            "remaining_amount": float(p.booking.remaining_amount or 0) if p.booking else 0,
            "client_id": p.client_id,
            "client_name": p.client.full_name if p.client else "",
            "amount": float(p.amount or 0),
            "payment_type": p.payment_type,
            "payment_method": p.payment_method,
            "payment_date": str(p.payment_date),
            "transaction_reference": p.transaction_reference or "",
            "payment_status": p.payment_status,
            "notes": p.notes or "",
            "created_at": p.created_at.isoformat() if p.created_at else None,
        }
        for p in rows
    ]


@router.post("/payments")
def record_payment(
    payload: PaymentCreate,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == payload.booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")

    payment = Payment(
        booking_id=booking.id,
        client_id=booking.client_id,
        amount=Decimal(str(payload.amount)),
        payment_type=payload.payment_type,
        payment_method=payload.payment_method,
        payment_date=payload.payment_date,
        transaction_reference=payload.transaction_reference,
        payment_status=payload.payment_status,
        notes=payload.notes,
        recorded_by_user_id=admin.id,
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)
    recalculate_booking_financials(db, booking)

    ip = request.client.host if request.client else "unknown"
    log_audit(
        db,
        admin,
        "record_payment",
        "payment",
        payment.id,
        f"Recorded {payment.payment_type} payment of {payment.amount} for {booking.booking_code}",
        ip,
    )

    return {
        "id": payment.id,
        "booking_id": booking.id,
        "booking_code": booking.booking_code,
        "amount": float(payment.amount),
        "remaining_amount": float(booking.remaining_amount),
        "payment_status": booking.payment_status,
    }


@router.put("/payments/{payment_id}")
def update_payment(
    payment_id: int,
    payload: PaymentUpdate,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found.")

    for k, v in payload.model_dump(exclude_unset=True).items():
        if k == "amount" and v is not None:
            setattr(payment, k, Decimal(str(v)))
        else:
            setattr(payment, k, v)
    db.commit()

    booking = db.query(Booking).filter(Booking.id == payment.booking_id).first()
    if booking:
        recalculate_booking_financials(db, booking)

    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "update_payment", "payment", payment.id, "Updated payment record", ip)
    return {"message": "Payment updated."}


@router.delete("/payments/{payment_id}")
def delete_payment(
    payment_id: int,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found.")
    booking_id = payment.booking_id
    db.delete(payment)
    db.commit()
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if booking:
        recalculate_booking_financials(db, booking)
    ip = request.client.host if request.client else "unknown"
    log_audit(db, admin, "delete_payment", "payment", payment_id, "Deleted payment record", ip)
    return {"message": "Payment record deleted."}
