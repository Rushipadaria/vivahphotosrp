# Database Documentation — Vivah Photos Bharuch

The complete normalized PostgreSQL DDL is located at [database/schema/schema.sql](./database/schema/schema.sql).

## Tables
1. `users` — Authentication credentials (`bcrypt` hashes), roles (`admin` | `client`), reset tokens, active state.
2. `clients` — Extended client profile linked 1-to-1 with `users.id`.
3. `services` — Photography & videography services (seeded with the 22 official services; admin manageable).
4. `bookings` — Core bookings with unique `booking_code`, dates, location, financials, payment/booking status.
5. `booking_services` — Services attached to each booking.
6. `events` — Event sessions linked to bookings for scheduling.
7. `team_members` — Studio staff (photographers, videographers, drone operators, editors, supporting crew).
8. `event_assignments` — Team member allocations indexed on `(team_member_id, assigned_date)` for overlap/double-booking detection.
9. `payments` — Payment transactions (`advance`, `partial`, `final`, `refund`) across `cash`, `upi`, `bank_transfer`, `other`.
10. `albums` — Private client albums and sub-galleries (`parent_album_id`).
11. `media_files` — Metadata and secure storage paths for photos and MP4 videos (no binaries stored in DB).
12. `photo_selections` — Per-client, per-media selection status (`pending` | `selected` | `rejected`).
13. `portfolio_categories` — Public portfolio categories (11 seeded categories).
14. `portfolio_items` — Admin-approved public portfolio images.
15. `youtube_videos` — Admin-managed YouTube links with auto-extracted `youtube_video_id`.
16. `testimonials` — Real client testimonials published by admin.
17. `site_settings` — CMS key-value settings (hero intro, About Me copy, uploaded banner/about/logo paths).
18. `contact_messages` — Logged Contact Us inquiries.
19. `notifications` — Admin and client portal notifications.
20. `audit_logs` — Security and admin action audit trail.

## Storage Folder Structure
```
backend/uploads/
  clients/client_{id}/events/event_{album_id}/
    photos/ (+ thumbs/)
    videos/
    album_covers/
  portfolio/{category}/ (+ thumbs/)
  website/
    logo/
    banners/
    about/
```
