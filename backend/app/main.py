from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config.database import Base, SessionLocal, engine
from app.config.seed import seed_initial_reference_data
from app.config.settings import settings
from app.routes import (
    admin_bookings,
    admin_clients_albums,
    admin_cms_exports,
    auth,
    client_portal,
    public,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_reference_data(db)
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
