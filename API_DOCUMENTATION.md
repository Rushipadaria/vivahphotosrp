# API Documentation — Vivah Photos Bharuch

Interactive OpenAPI/Swagger documentation is automatically served at `GET /docs` when the backend is running.

## Public Endpoints (`/api/public`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/public/settings` | Official business settings, hero intro, About Me, banner URLs |
| GET | `/api/public/services` | Active photography services ordered by `display_order` |
| GET | `/api/public/portfolio/categories` | Active portfolio categories |
| GET | `/api/public/portfolio` | Approved portfolio items (`?category=`, `?featured_only=`) |
| GET | `/api/public/videos` | Published YouTube videos (`?featured_only=`) |
| GET | `/api/public/testimonials` | Published real client testimonials |
| POST | `/api/public/contact` | Logs contact inquiry & returns official `whatsapp_url` |
| GET | `/api/public/media/{path}` | Serves ONLY `portfolio/` and `website/` assets (403 for private client files) |

## Authentication (`/api/auth`)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/admin/login` | Admin login (rate-limited, bcrypt, JWT + HttpOnly cookie) |
| POST | `/api/auth/client/login` | Client login (rate-limited, bcrypt, JWT + HttpOnly cookie) |
| POST | `/api/auth/logout` | Clears session cookie |
| GET | `/api/auth/me` | Returns current authenticated user |
| POST | `/api/auth/forgot-password` | Issues password reset token |
| POST | `/api/auth/reset-password` | Completes reset with valid token |
| POST | `/api/auth/change-password` | Updates password for logged-in user |

## Admin Endpoints (`/api/admin`, requires `admin` role)
- **Overview:** `GET /api/admin/dashboard/overview`
- **Bookings:** `GET/POST /api/admin/bookings`, `GET/PUT/DELETE /api/admin/bookings/{id}`
- **Calendar:** `GET /api/admin/calendar`
- **Team & Assignments:** `GET/POST /api/admin/team`, `PUT/DELETE /api/admin/team/{id}`, `POST /api/admin/assignments`, `DELETE /api/admin/assignments/{id}` (returns double-booking conflict warning when applicable)
- **Payments:** `GET/POST /api/admin/payments`, `PUT/DELETE /api/admin/payments/{id}`
- **Clients:** `GET/POST /api/admin/clients`, `GET/PUT/DELETE /api/admin/clients/{id}`, `POST /api/admin/clients/{id}/credentials`
- **Albums & Media:** `GET/POST /api/admin/albums`, `GET/PUT/DELETE /api/admin/albums/{id}`, `POST /api/admin/albums/{id}/upload`, `POST /api/admin/albums/{id}/cover`, `POST /api/admin/albums/{id}/reopen-selection`, `GET /api/admin/albums/{id}/selected-zip`, `GET /api/admin/media/{id}/thumb`, `GET /api/admin/media/{id}/file`, `DELETE /api/admin/media/{id}`
- **CMS:** `/api/admin/cms/services`, `/api/admin/cms/portfolio`, `/api/admin/cms/portfolio/categories`, `/api/admin/cms/videos`, `/api/admin/cms/testimonials`, `/api/admin/cms/settings`, `POST /api/admin/cms/upload-asset/{banners|about|logo}`
- **Inquiries & Audit:** `GET /api/admin/contact-messages`, `PUT /api/admin/contact-messages/{id}/status`, `GET /api/admin/audit-logs`
- **Excel Exports (`.xlsx`):** `GET /api/admin/exports/{report_type}` where `report_type` is one of:
  `all_bookings`, `monthly_bookings`, `client_details`, `event_details`, `payment_reports`, `outstanding_payments`, `team_assignments`, `event_calendar`, `album_selections`.

## Client Portal Endpoints (`/api/client`, requires `client` role & strict ownership)
- `GET /api/client/dashboard`
- `GET /api/client/bookings` (read-only financials)
- `GET /api/client/payments`
- `GET /api/client/albums`, `GET /api/client/albums/{id}`, `GET /api/client/albums/{id}/cover`
- `GET /api/client/videos`
- `POST /api/client/albums/{id}/selection` (select/reject/pending)
- `POST /api/client/albums/{id}/submit-selection`
- `GET /api/client/media/{id}/thumb`, `GET /api/client/media/{id}/file`, `GET /api/client/media/{id}/download`
- `GET /api/client/albums/{id}/download-all` (ZIP)
- `GET /api/client/albums/{id}/download-selected` (ZIP)
- `PUT /api/client/profile`
