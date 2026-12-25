"""
Secure CLI utility to create or promote an authorized Admin account.
No default or hardcoded credentials exist anywhere in the codebase.

Usage:
    cd backend
    python -m app.cli_create_admin
"""
import getpass
import os
import sys

from app.config.database import Base, SessionLocal, engine
from app.config.seed import seed_initial_reference_data
from app.models.models import User
from app.services.auth_service import hash_password


def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_reference_data(db)

        email = os.environ.get("ADMIN_EMAIL") or input("Admin email: ").strip().lower()
        if not email or "@" not in email:
            print("Error: Valid email is required.")
            sys.exit(1)

        full_name = os.environ.get("ADMIN_FULL_NAME") or input("Admin full name: ").strip()
        if not full_name:
            full_name = "Vivah Photos Bharuch Admin"

        phone = os.environ.get("ADMIN_PHONE") or input("Phone (optional, press Enter to skip): ").strip() or None

        password = os.environ.get("ADMIN_PASSWORD")
        if not password:
            password = getpass.getpass("Admin password (min 8 chars): ")
            confirm = getpass.getpass("Confirm password: ")
            if password != confirm:
                print("Error: Passwords do not match.")
                sys.exit(1)

        if len(password) < 8:
            print("Error: Password must be at least 8 characters.")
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
            user = User(
                email=email,
                password_hash=hash_password(password),
                full_name=full_name,
                phone=phone,
                role="admin",
                is_active=True,
            )
            db.add(user)
            db.commit()
            print(f"Created admin account: {email}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
