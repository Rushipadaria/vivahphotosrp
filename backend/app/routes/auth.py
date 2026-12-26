from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field, field_validator
import re
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.config.settings import settings
from app.middleware.auth import get_current_user, log_audit
from app.models.models import Client, User
from app.services.auth_service import (
    check_login_rate_limit,
    clear_login_attempts,
    create_access_token,
    generate_reset_token,
    hash_password,
    hash_reset_token,
    record_failed_login,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", v):
            raise ValueError("Please enter a valid email address.")
        return v


class ForgotPasswordRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", v):
            raise ValueError("Please enter a valid email address.")
        return v


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=10)
    new_password: str = Field(..., min_length=8)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8)


class InitialAdminSetupRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=255)
    email: str = Field(..., min_length=3, max_length=255)
    phone: Optional[str] = None
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", v):
            raise ValueError("Please enter a valid email address.")
        return v


def _perform_login(payload: LoginRequest, expected_role: str, request: Request, response: Response, db: Session):
    ip = request.client.host if request.client else "unknown"
    rate_key = f"{expected_role}:{ip}:{payload.email.lower()}"
    allowed, retry_after = check_login_rate_limit(rate_key)
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Too many failed login attempts. Please try again in {retry_after} seconds.",
        )

    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or user.role != expected_role or not verify_password(payload.password, user.password_hash):
        record_failed_login(rate_key)
        log_audit(
            db,
            None,
            f"failed_{expected_role}_login",
            "user",
            payload.email.lower(),
            f"Failed login attempt for {expected_role}",
            ip,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Please contact Vivah Photos Bharuch.",
        )

    if expected_role == "client":
        client = db.query(Client).filter(Client.user_id == user.id).first()
        if not client or not client.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Client account is inactive. Please contact the studio.",
            )

    clear_login_attempts(rate_key)
    user.last_login_at = datetime.now(timezone.utc)
    db.commit()

    token = create_access_token(user.id, user.email, user.role)
    response.set_cookie(
        key="vpb_access_token",
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.APP_ENV == "production",
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )

    log_audit(db, user, f"{expected_role}_login", "user", user.id, f"{expected_role.title()} signed in", ip)

    client_profile = None
    if user.role == "client" and user.client_profile:
        client_profile = {
            "id": user.client_profile.id,
            "client_code": user.client_profile.client_code,
            "full_name": user.client_profile.full_name,
            "phone": user.client_profile.phone,
        }

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "phone": user.phone,
            "role": user.role,
            "client": client_profile,
        },
    }


@router.get("/admin/setup-status")
def admin_setup_status(db: Session = Depends(get_db)):
    has_admin = db.query(User).filter(User.role == "admin", User.is_active.is_(True)).count() > 0
    return {"needs_setup": not has_admin}


@router.post("/admin/register-initial")
def register_initial_admin(
    payload: InitialAdminSetupRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    """Creates the first admin account ONLY when zero active admin accounts exist."""
    has_admin = db.query(User).filter(User.role == "admin", User.is_active.is_(True)).count() > 0
    if has_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="An admin account already exists. Please sign in and use the Admin Register Panel inside the dashboard.",
        )

    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        phone=(payload.phone or "").strip() or None,
        role="admin",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    ip = request.client.host if request.client else "unknown"
    log_audit(db, user, "initial_admin_registered", "user", user.id, "First admin account created via setup screen", ip)

    token = create_access_token(user.id, user.email, user.role)
    response.set_cookie(
        key="vpb_access_token",
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.APP_ENV == "production",
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "phone": user.phone,
            "role": user.role,
            "client": None,
        },
    }


@router.post("/admin/login")
def admin_login(payload: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    return _perform_login(payload, "admin", request, response, db)


@router.post("/client/login")
def client_login(payload: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    return _perform_login(payload, "client", request, response, db)


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("vpb_access_token")
    return {"message": "Signed out successfully."}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    client_profile = None
    if current_user.role == "client" and current_user.client_profile:
        c = current_user.client_profile
        client_profile = {
            "id": c.id,
            "client_code": c.client_code,
            "full_name": c.full_name,
            "email": c.email,
            "phone": c.phone,
            "alternate_phone": c.alternate_phone,
            "address": c.address,
            "city": c.city,
            "country": c.country,
        }
    return {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "phone": current_user.phone,
        "role": current_user.role,
        "last_login_at": current_user.last_login_at.isoformat() if current_user.last_login_at else None,
        "client": client_profile,
    }


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    ip = request.client.host if request.client else "unknown"
    reset_info: Optional[dict] = None

    if user and user.is_active:
        raw_token, token_hash, expires_at = generate_reset_token()
        user.reset_token_hash = token_hash
        user.reset_token_expires_at = expires_at
        db.commit()
        log_audit(db, user, "password_reset_requested", "user", user.id, "Password reset token issued", ip)
        # In development mode only, return token metadata so the owner can test without SMTP configured.
        # In production, send via configured transactional email service instead of returning the token.
        if settings.APP_ENV == "development":
            reset_info = {
                "development_note": "SMTP is not configured in development mode. Use this reset token on the Reset Password page.",
                "reset_token": raw_token,
                "expires_at": expires_at.isoformat(),
            }

    resp = {
        "message": "If an active account matches that email, password reset instructions have been prepared."
    }
    if reset_info:
        resp["reset"] = reset_info
    return resp


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, request: Request, db: Session = Depends(get_db)):
    token_hash = hash_reset_token(payload.token)
    user = db.query(User).filter(User.reset_token_hash == token_hash).first()
    if not user or not user.reset_token_expires_at:
        raise HTTPException(status_code=400, detail="Invalid or expired password reset token.")

    exp = user.reset_token_expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Password reset token has expired.")

    user.password_hash = hash_password(payload.new_password)
    user.reset_token_hash = None
    user.reset_token_expires_at = None
    db.commit()

    ip = request.client.host if request.client else "unknown"
    log_audit(db, user, "password_reset_completed", "user", user.id, "Password reset via token", ip)
    return {"message": "Password has been reset successfully. You may now sign in."}


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if payload.current_password == payload.new_password:
        raise HTTPException(status_code=400, detail="New password must be different from current password.")

    current_user.password_hash = hash_password(payload.new_password)
    db.commit()

    ip = request.client.host if request.client else "unknown"
    log_audit(db, current_user, "password_changed", "user", current_user.id, "User changed password", ip)
    return {"message": "Password updated successfully."}
