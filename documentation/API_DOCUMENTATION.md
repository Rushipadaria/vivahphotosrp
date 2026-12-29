# API Documentation — Vivah Photos Bharuch

Base URL: `/api` (plus `GET /health`)

Authentication: `Authorization: Bearer <JWT_TOKEN>`

## Health
- `GET /health` — Verifies server status and real PostgreSQL connectivity (`200 ok` or `503 degraded`).

## Authentication (`/api/auth`)
- `POST /api/auth/login` — Email & password login (`expectedRole`: optional `'admin' | 'client'`). Rate-limited.
- `GET /api/auth/me` — Returns current authenticated user profile.
- `POST /api/auth/change-password` — Authenticated password change.
- `POST /api/auth/forgot-password` — Requests reset token (hashed in DB, rate-limited).
- `POST /api/auth/reset-password` — Completes reset using valid token.
- `POST /api/auth/logout` — Logs audit event and returns success.

## Admin (`/api/admin`) — Admin Only
- `GET /api/admin/dashboard` — Live PostgreSQL KPIs, recent bookings, upcoming events.
- `GET /api/admin/audit-logs` — Security audit trail.

## Clients (`/api/clients`)
Client portal self endpoints (Client Only):
- `GET /api/clients/me/overview`
- `GET /api/clients/me/bookings`
- `GET /api/clients/me/payments`
- `PATCH /api/clients/me/profile`

Admin management endpoints (Admin Only):
- `GET /api/clients` — Search & filter clients.
- `GET /api/clients/:id` — Detailed client history (bookings, albums, payments).
- `POST /api/clients` — Create client (with optional portal credentials).
- `PATCH /api/clients/:id` — Update client or deactivate account.
- `POST /api/clients/:id/credentials` — Provision or reset client portal login.
- `DELETE /api/clients/:id` — Delete client with no bookings.

## Bookings (`/api/bookings`) — Admin Only
- `GET /api/bookings` — Filter by `search`, `status`, `paymentStatus`.
- `GET /api/bookings/:id` — Full booking details, services, payments, events.
- `POST /api/bookings` — Creates booking, primary calendar event, services, and optional advance payment transactionally.
- `PATCH /api/bookings/:id` — Updates booking & recalculates remaining amount and payment status.
- `DELETE /api/bookings/:id` — Cancels booking and linked events.

## Calendar (`/api/calendar`) — Admin Only
- `GET /api/calendar` — Returns events + automatic overlapping team member conflict warnings.
- `POST /api/calendar` — Add sub-event under a booking.
- `PATCH /api/calendar/:id` — Update event details/status.

## Payments (`/api/payments`) — Admin Only
- `GET /api/payments` — Summary, transactions, and outstanding balances.
- `POST /api/payments` — Records advance/partial/final payment transactionally and recalculates booking balance.
- `DELETE /api/payments/:id` — Deletes payment and recalculates booking balance.

## Team (`/api/team`) — Admin Only
- `GET /api/team`, `POST /api/team`, `PATCH /api/team/:id`, `DELETE /api/team/:id`
- `GET /api/team/assignments`, `POST /api/team/assignments` (returns conflict warning if double-booked), `DELETE /api/team/assignments/:assignmentId`

## Albums & Media (`/api/albums`, `/api/media`)
- `GET /api/albums` — Admin sees all; client sees only own published albums.
- `GET /api/albums/:id` — Authorized album detail with media list and selection counts.
- `GET /api/albums/:id/cover` — Authorized cover stream.
- `POST /api/albums/:id/submit-selection` — Client submits & locks final selections.
- `POST /api/albums`, `PATCH /api/albums/:id`, `POST /api/albums/:id/cover`, `POST /api/albums/:id/reopen-selection`, `DELETE /api/albums/:id` — Admin only.
- `POST /api/media/albums/:albumId/upload` — Admin bulk photo/video upload with Sharp WebP thumbnail generation.
- `GET /api/media/:id/thumbnail` — Authorized thumbnail stream.
- `GET /api/media/:id/file` — Authorized full-resolution stream.
- `GET /api/media/:id/download` — Authorized attachment download (respects `allow_downloads`).
- `PUT /api/media/:id/selection` — Select/reject/pending status update (locked after final submission for clients).
- `GET /api/media/albums/:albumId/zip?mode=all|selected` — Authorized Archiver ZIP stream.
- `DELETE /api/media/:id` — Admin only.

## Public Website & CMS
- `GET /api/services` (+ admin `GET /all`, `POST /`, `PATCH /:id`, `DELETE /:id`)
- `GET /api/portfolio` (+ public `/:id/image`, `/:id/thumbnail` for approved items; admin `/all`, `/:id/admin-image`, `POST /`, `PATCH /:id`, `DELETE /:id`)
- `GET /api/youtube` (+ admin `/all`, `POST /`, `PATCH /:id`, `DELETE /:id` with auto YouTube ID extraction)
- `GET /api/cms/public` (+ admin `PUT /sections/:key`, testimonials CRUD)
- `POST /api/contact` — Validates, saves inquiry, returns encoded WhatsApp URL `https://wa.me/919898714618?text=...` (+ admin `GET /`, `PATCH /:id`)

## Excel Exports (`/api/exports`) — Admin Only
- `GET /api/exports/:reportType` where `reportType` is one of:
  `bookings`, `monthly-bookings`, `clients`, `events`, `calendar`, `payments`, `outstanding-payments`, `team-assignments`, `photo-selections`
  Supports optional `?from=YYYY-MM-DD&to=YYYY-MM-DD&albumId=UUID`.

## Notifications (`/api/notifications`)
- `GET /api/notifications`
- `PATCH /api/notifications/read-all`
