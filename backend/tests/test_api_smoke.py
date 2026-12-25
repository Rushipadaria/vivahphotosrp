import io
import os
import tempfile
from datetime import date

# Use an isolated temp SQLite database & upload folder for testing
_tmp_dir = tempfile.mkdtemp(prefix="vpb_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(_tmp_dir, 'test.db').replace(os.sep, '/')}"
os.environ["UPLOAD_DIR"] = os.path.join(_tmp_dir, "uploads")
os.environ["APP_ENV"] = "development"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-for-automated-smoke-tests-only"

from fastapi.testclient import TestClient
from PIL import Image

from app.config.database import Base, SessionLocal, engine
from app.config.seed import seed_initial_reference_data
from app.main import app
from app.models.models import User
from app.services.auth_service import hash_password


def _make_test_jpeg() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (200, 150), color=(168, 139, 98)).save(buf, format="JPEG")
    return buf.getvalue()


def run_smoke_tests():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_initial_reference_data(db)
    # Create temporary test admin account strictly in the temp DB
    db.add(User(
        email="admin.test@example.com",
        password_hash=hash_password("StrongTestPass!1"),
        full_name="Test Admin",
        role="admin",
        is_active=True,
    ))
    db.commit()
    db.close()

    with TestClient(app) as client:
        # 1. Health & Public reference data
        assert client.get("/api/health").status_code == 200
        services = client.get("/api/public/services").json()
        assert len(services) == 22, f"Expected 22 services, got {len(services)}"
        cats = client.get("/api/public/portfolio/categories").json()
        assert len(cats) == 11, f"Expected 11 portfolio categories, got {len(cats)}"
        settings_data = client.get("/api/public/settings").json()
        assert settings_data["phone"] == "9898714618"
        assert settings_data["email"] == "vivahphotosrp@gmail.com"
        assert "1989" in settings_data["about_content"]

        # 2. Public contact WhatsApp URL
        contact_res = client.post("/api/public/contact", json={
            "full_name": "Riya Patel",
            "phone": "9876543210",
            "email": "riya@example.com",
            "event_type": "Wedding Photography",
            "event_date": "2026-12-20",
            "event_location": "Bharuch, Gujarat",
            "message": "Looking for full wedding coverage.",
        })
        assert contact_res.status_code == 200
        wa_url = contact_res.json()["whatsapp_url"]
        assert wa_url.startswith("https://wa.me/919898714618?text=")

        # 3. Private media must NEVER be exposed via public endpoint
        assert client.get("/api/public/media/clients/client_1/events/event_1/photos/secret.jpg").status_code == 403

        # 4. Admin login
        login = client.post("/api/auth/admin/login", json={
            "email": "admin.test@example.com",
            "password": "StrongTestPass!1",
        })
        assert login.status_code == 200
        adm_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        # 5. Create Client with portal login
        cl = client.post("/api/admin/clients", headers=adm_headers, json={
            "full_name": "Aarav Shah",
            "email": "aarav@example.com",
            "phone": "9988776655",
            "city": "Bharuch",
            "country": "India",
            "create_login": True,
            "password": "ClientPass!1",
        })
        assert cl.status_code == 200
        client_id = cl.json()["id"]

        # 6. Create Team Member & Booking + check double-booking warning
        tm = client.post("/api/admin/team", headers=adm_headers, json={
            "full_name": "Karan Mehta",
            "role": "Photographer",
        })
        assert tm.status_code == 200
        tm_id = tm.json()["id"]

        today_str = date.today().isoformat()
        b1 = client.post("/api/admin/bookings", headers=adm_headers, json={
            "client_id": client_id,
            "event_type": "Wedding Photography",
            "event_date": today_str,
            "event_location": "Bharuch",
            "total_amount": 50000,
            "advance_amount": 15000,
            "assigned_team_member_ids": [tm_id],
        })
        assert b1.status_code == 200
        b1_data = b1.json()
        assert b1_data["paid_amount"] == 15000.0
        assert b1_data["remaining_amount"] == 35000.0
        assert b1_data["payment_status"] == "partial"

        b2 = client.post("/api/admin/bookings", headers=adm_headers, json={
            "client_id": client_id,
            "event_type": "Pre-Wedding Photography",
            "event_date": today_str,
            "event_location": "Surat",
            "total_amount": 20000,
            "advance_amount": 0,
            "assigned_team_member_ids": [tm_id],
        })
        assert b2.status_code == 200
        assert len(b2.json()["warnings"]) == 1, "Expected double-booking warning!"

        # 7. YouTube ID extraction & validation
        bad_vid = client.post("/api/admin/cms/videos", headers=adm_headers, json={
            "title": "Bad Link",
            "youtube_url": "https://example.com/not-youtube",
        })
        assert bad_vid.status_code == 400
        good_vid = client.post("/api/admin/cms/videos", headers=adm_headers, json={
            "title": "Test Highlight",
            "youtube_url": "https://youtu.be/dQw4w9WgXcQ",
        })
        assert good_vid.status_code == 200
        assert good_vid.json()["youtube_video_id"] == "dQw4w9WgXcQ"

        # 8. Album creation + bulk image upload + thumbnail generation
        alb = client.post("/api/admin/albums", headers=adm_headers, json={
            "client_id": client_id,
            "booking_id": b1_data["id"],
            "title": "Wedding Day",
            "is_published": True,
            "allow_downloads": True,
            "allow_selection": True,
        })
        assert alb.status_code == 200
        album_id = alb.json()["id"]

        jpeg = _make_test_jpeg()
        up = client.post(
            f"/api/admin/albums/{album_id}/upload",
            headers=adm_headers,
            files=[
                ("files", ("photo1.jpg", jpeg, "image/jpeg")),
                ("files", ("photo2.jpg", jpeg, "image/jpeg")),
            ],
        )
        assert up.status_code == 200
        assert up.json()["uploaded_count"] == 2
        media_id_1 = up.json()["uploaded"][0]["id"]

        # 9. Client login, RBAC check, selection, ZIP download
        cl_login = client.post("/api/auth/client/login", json={
            "email": "aarav@example.com",
            "password": "ClientPass!1",
        })
        assert cl_login.status_code == 200
        cl_headers = {"Authorization": f"Bearer {cl_login.json()['access_token']}"}

        # Client MUST NOT access admin routes
        assert client.get("/api/admin/dashboard/overview", headers=cl_headers).status_code == 403

        # Client selects a photo & submits
        sel = client.post(f"/api/client/albums/{album_id}/selection", headers=cl_headers, json={
            "media_file_id": media_id_1,
            "status": "selected",
        })
        assert sel.status_code == 200
        assert sel.json()["selected_count"] == 1

        zip_all = client.get(f"/api/client/albums/{album_id}/download-all", headers=cl_headers)
        assert zip_all.status_code == 200
        assert zip_all.headers["content-type"] == "application/zip"

        zip_sel = client.get(f"/api/client/albums/{album_id}/download-selected", headers=cl_headers)
        assert zip_sel.status_code == 200

        # 10. Excel Export (.xlsx)
        xlsx = client.get("/api/admin/exports/all_bookings", headers=adm_headers)
        assert xlsx.status_code == 200
        assert "spreadsheetml.sheet" in xlsx.headers["content-type"]

    print("ALL 10 SMOKE TESTS PASSED SUCCESSFULLY!")


if __name__ == "__main__":
    run_smoke_tests()
