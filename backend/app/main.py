from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config.database import Base, SessionLocal, engine
from app.config.seed import seed_initial_reference_data
from app.config.settings import settings
from app.models.models import User
from app.services.auth_service import hash_password, verify_password
from app.routes import (
    admin_bookings,
    admin_clients_albums,
    admin_cms_exports,
    auth,
    client_portal,
    public,
)


def _ensure_env_admin(db) -> None:
    email = (settings.ADMIN_EMAIL or "").strip().lower()
    password = settings.ADMIN_PASSWORD or ""
    if not email or not password or len(password) < 8:
        return
    full_name = (settings.ADMIN_FULL_NAME or "Vivah Photos Bharuch Admin").strip()
    phone = (settings.ADMIN_PHONE or "").strip() or None

    existing = db.query(User).filter(User.email == email).first()
    if existing:
        changed = False
        if existing.role != "admin":
            existing.role = "admin"
            changed = True
        if not existing.is_active:
            existing.is_active = True
            changed = True
        if existing.full_name != full_name:
            existing.full_name = full_name
            changed = True
        if phone and existing.phone != phone:
            existing.phone = phone
            changed = True
        if not verify_password(password, existing.password_hash):
            existing.password_hash = hash_password(password)
            changed = True
        if changed:
            db.commit()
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


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_reference_data(db)
        _ensure_env_admin(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Vivah Photos Bharuch API",
    description="Official website and client management system backend for Vivah Photos Bharuch.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


@app.get("/")
def root():
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "health": "/api/health",
        "docs": "/docs",
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "environment": settings.APP_ENV,
    }


app.include_router(public.router)
app.include_router(auth.router)
app.include_router(admin_bookings.router)
app.include_router(admin_clients_albums.router)
app.include_router(admin_cms_exports.router)
app.include_router(client_portal.router)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected server error occurred. Please try again."},
    )
