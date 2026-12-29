# Database Documentation — Vivah Photos Bharuch

PostgreSQL normalized relational schema located in [001_initial_schema.sql](../database/migrations/001_initial_schema.sql).

## Design Principles
- Zero large binary media stored inside PostgreSQL (only metadata & storage keys).
- All queries use parameterized placeholders (`$1, $2, ...`) via `node-postgres (pg)`.
- Multi-step financial and account operations execute inside PostgreSQL transactions (`BEGIN` / `COMMIT` / `ROLLBACK`).
- Automatic `updated_at` triggers keep audit timestamps accurate.
- UUID primary keys (`pgcrypto` `gen_random_uuid()`).

## Tables (19 Core Tables + Migration Tracker)
1. `schema_migrations` — Tracks applied SQL migration filenames.
2. `users` — Admin and client authentication accounts (`bcrypt` password hashes, role check).
3. `clients` — Client contact records linked optionally to `users`.
4. `services` — Public photography services catalog (22 official services seeded via `npm run seed:services`).
5. `bookings` — Bookings with `total_amount`, `advance_amount`, `paid_amount`, `remaining_amount`, `payment_status`, `booking_status`.
6. `booking_services` — Services attached to each booking.
7. `events` — Calendar events and sub-events linked to bookings and clients.
8. `team_members` — Photographers, videographers, drone operators, editors, and support staff.
9. `event_assignments` — Unique `(event_id, team_member_id)` assignments with responsibility notes.
10. `payments` — Payment ledger (`advance`, `partial`, `final`; `cash`, `upi`, `bank_transfer`, `other`).
11. `albums` — Private client galleries with `allow_downloads`, `allow_selection`, `selection_status`, `is_published`.
12. `media_files` — Metadata for uploaded photos/videos (storage key, thumbnail key, dimensions, MIME type, size).
13. `photo_selections` — Per-photo client selection state (`pending`, `selected`, `rejected`) and comments.
14. `portfolio_items` — Public portfolio items (only `is_approved = TRUE` served publicly).
15. `youtube_videos` — Embedded YouTube video gallery entries with extracted `video_id`.
16. `testimonials` — Real client testimonials (only `is_published = TRUE` served publicly).
17. `cms_sections` — Key-value JSONB content blocks for editable homepage copy.
18. `contact_messages` — Website inquiry submissions with generated WhatsApp link.
19. `notifications` — Admin and client portal notifications.
20. `audit_logs` — Security and activity audit log.
