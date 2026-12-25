"""
Create or update the authorized Admin account from environment variables (.env).
No interactive password prompts and no hardcoded credentials in source code.

Required environment variables (set in backend/.env or host dashboard):
    ADMIN_EMAIL
    ADMIN_PASSWORD   (minimum 8 characters)
    ADMIN_FULL_NAME  (optional)
    ADMIN_PHONE      (optional)

Usage:
    cd backend
    python -m app.cli_create_admin
"""
import sys

from app.config.database import Base, SessionLocal, engine
from app.config.seed import seed_initial_reference_data
from app.config.settings import settings
from app.models.models import User
from app.services.auth_service import hash_password


def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_reference_data(db)

        email = (settings.ADMIN_EMAIL or "").strip().lower()
        password = settings.ADMIN_PASSWORD or ""
        full_name = (settings.ADMIN_FULL_NAME or "Vivah Photos Bharuch Admin").strip()
        phone = (settings.ADMIN_PHONE or "").strip() or None

        if not email or "@" not in email:
            print("Error: ADMIN_EMAIL environment variable is missing or invalid.")
            sys.exit(1)

        if len(password) < 8:
            print("Error: ADMIN_PASSWORD environment variable must be at least 8 characters.")
            sys.exit(1)

        existing = db.query(User).filter(User.email == email).first()
        if existing:
            existing.password_hash = hash_password(password)
            existing.full_name = full_name
            existing.phone = phone or existing.phone
            existing.role = "admin"
            existing.is_active = True
            db.commit()
            print(f"Updated existing admin account: {email}")
        else:
            db.add(
                User(
                    email=email,
                    password_hash=hash_password(password),
                    full_name=full_name,
                    phone=phone,
                    role="admin",
                    is_active=True,
                )
            )
            db.commit()
            print(f"Created admin account: {email}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
