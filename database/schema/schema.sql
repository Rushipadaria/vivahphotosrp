-- ============================================================================
-- Vivah Photos Bharuch - Normalized PostgreSQL Database Schema
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. USERS (Authentication & RBAC for Admin and Client)
CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(255) NOT NULL,
    phone           VARCHAR(30),
    role            VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'client')),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    reset_token_hash VARCHAR(255),
    reset_token_expires_at TIMESTAMPTZ,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(is_active);

-- 2. CLIENTS (Extended client profile linked to users)
CREATE TABLE IF NOT EXISTS clients (
    id              SERIAL PRIMARY KEY,
    user_id         INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    client_code     VARCHAR(40) NOT NULL UNIQUE,
    full_name       VARCHAR(255) NOT NULL,
    email           VARCHAR(255) NOT NULL,
    phone           VARCHAR(30) NOT NULL,
    alternate_phone VARCHAR(30),
    address         TEXT,
    city            VARCHAR(120),
    country         VARCHAR(100) DEFAULT 'India',
    notes           TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email);
CREATE INDEX IF NOT EXISTS idx_clients_phone ON clients(phone);

-- 3. SERVICES (Public & Booking service catalog)
CREATE TABLE IF NOT EXISTS services (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(200) NOT NULL UNIQUE,
    slug            VARCHAR(220) NOT NULL UNIQUE,
    category        VARCHAR(100) NOT NULL DEFAULT 'Photography',
    short_description TEXT,
    description     TEXT,
    icon_name       VARCHAR(60) DEFAULT 'Camera',
    cover_image_path VARCHAR(500),
    display_order   INTEGER NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_services_order ON services(display_order, is_active);

-- 4. BOOKINGS (Core booking records)
CREATE TABLE IF NOT EXISTS bookings (
    id                  SERIAL PRIMARY KEY,
    booking_code        VARCHAR(50) NOT NULL UNIQUE,
    client_id           INTEGER NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
    event_type          VARCHAR(150) NOT NULL,
    event_date          DATE NOT NULL,
    event_time          VARCHAR(30),
    end_date            DATE,
    event_location      VARCHAR(500) NOT NULL,
    total_amount        NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (total_amount >= 0),
    advance_amount      NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (advance_amount >= 0),
    paid_amount         NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (paid_amount >= 0),
    remaining_amount    NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    payment_status      VARCHAR(30) NOT NULL DEFAULT 'unpaid'
                        CHECK (payment_status IN ('unpaid', 'partial', 'paid', 'refunded')),
    booking_status      VARCHAR(30) NOT NULL DEFAULT 'pending'
                        CHECK (booking_status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled')),
    special_instructions TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bookings_client ON bookings(client_id);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(event_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(booking_status);

-- 5. BOOKING_SERVICES (Many-to-many join between bookings and services)
CREATE TABLE IF NOT EXISTS booking_services (
    id              SERIAL PRIMARY KEY,
    booking_id      INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    service_id      INTEGER REFERENCES services(id) ON DELETE SET NULL,
    service_name    VARCHAR(200) NOT NULL,
    quantity        INTEGER NOT NULL DEFAULT 1,
    unit_price      NUMERIC(12, 2) NOT NULL DEFAULT 0.00
);
CREATE INDEX IF NOT EXISTS idx_booking_services_booking ON booking_services(booking_id);

-- 6. EVENTS (Individual event days/sessions under a booking)
CREATE TABLE IF NOT EXISTS events (
    id              SERIAL PRIMARY KEY,
    booking_id      INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    client_id       INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    title           VARCHAR(255) NOT NULL,
    event_date      DATE NOT NULL,
    start_time      VARCHAR(20),
    end_time        VARCHAR(20),
    location        VARCHAR(500),
    status          VARCHAR(30) NOT NULL DEFAULT 'upcoming'
                    CHECK (status IN ('upcoming', 'in_progress', 'completed', 'cancelled')),
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);
CREATE INDEX IF NOT EXISTS idx_events_booking ON events(booking_id);

-- 7. TEAM_MEMBERS (Photographers, videographers, drone operators, editors, staff)
CREATE TABLE IF NOT EXISTS team_members (
    id              SERIAL PRIMARY KEY,
    full_name       VARCHAR(255) NOT NULL,
    role            VARCHAR(120) NOT NULL,
    phone           VARCHAR(30),
    email           VARCHAR(255),
    specialization  TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. EVENT_ASSIGNMENTS (Team allocation per booking/event with overlap detection)
CREATE TABLE IF NOT EXISTS event_assignments (
    id                  SERIAL PRIMARY KEY,
    booking_id          INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    event_id            INTEGER REFERENCES events(id) ON DELETE CASCADE,
    team_member_id      INTEGER NOT NULL REFERENCES team_members(id) ON DELETE CASCADE,
    assigned_role       VARCHAR(150),
    responsibilities    TEXT,
    assigned_date       DATE NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_assignments_booking ON event_assignments(booking_id);
CREATE INDEX IF NOT EXISTS idx_assignments_member_date ON event_assignments(team_member_id, assigned_date);

-- 9. PAYMENTS (Payment records linked to bookings and clients)
CREATE TABLE IF NOT EXISTS payments (
    id                      SERIAL PRIMARY KEY,
    booking_id              INTEGER NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
    client_id               INTEGER NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
    amount                  NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    payment_type            VARCHAR(30) NOT NULL DEFAULT 'partial'
                            CHECK (payment_type IN ('advance', 'partial', 'final', 'refund')),
    payment_method          VARCHAR(30) NOT NULL DEFAULT 'upi'
                            CHECK (payment_method IN ('cash', 'upi', 'bank_transfer', 'other')),
    payment_date            DATE NOT NULL,
    transaction_reference   VARCHAR(255),
    payment_status          VARCHAR(30) NOT NULL DEFAULT 'completed'
                            CHECK (payment_status IN ('pending', 'completed', 'refunded')),
    notes                   TEXT,
    recorded_by_user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_client ON payments(client_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);

-- 10. ALBUMS (Private client albums and sub-galleries)
CREATE TABLE IF NOT EXISTS albums (
    id                  SERIAL PRIMARY KEY,
    client_id           INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    booking_id          INTEGER REFERENCES bookings(id) ON DELETE SET NULL,
    event_id            INTEGER REFERENCES events(id) ON DELETE SET NULL,
    parent_album_id     INTEGER REFERENCES albums(id) ON DELETE CASCADE,
    title               VARCHAR(255) NOT NULL,
    description         TEXT,
    cover_media_id      INTEGER,
    cover_image_path    VARCHAR(500),
    is_published        BOOLEAN NOT NULL DEFAULT FALSE,
    allow_downloads     BOOLEAN NOT NULL DEFAULT TRUE,
    allow_selection     BOOLEAN NOT NULL DEFAULT TRUE,
    selection_submitted BOOLEAN NOT NULL DEFAULT FALSE,
    selection_submitted_at TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_albums_client ON albums(client_id);
CREATE INDEX IF NOT EXISTS idx_albums_parent ON albums(parent_album_id);

-- 11. MEDIA_FILES (Private photo & video metadata; binaries live on disk/S3)
CREATE TABLE IF NOT EXISTS media_files (
    id                  SERIAL PRIMARY KEY,
    album_id            INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
    client_id           INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    media_type          VARCHAR(20) NOT NULL CHECK (media_type IN ('photo', 'video')),
    original_filename   VARCHAR(500) NOT NULL,
    stored_filename     VARCHAR(500) NOT NULL,
    storage_path        VARCHAR(1000) NOT NULL,
    thumbnail_path      VARCHAR(1000),
    mime_type           VARCHAR(100) NOT NULL,
    file_size_bytes     BIGINT NOT NULL DEFAULT 0,
    width               INTEGER,
    height              INTEGER,
    description         TEXT,
    display_order       INTEGER NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_media_album ON media_files(album_id);
CREATE INDEX IF NOT EXISTS idx_media_client ON media_files(client_id);

-- 12. PHOTO_SELECTIONS (Client select/reject state per media file)
CREATE TABLE IF NOT EXISTS photo_selections (
    id              SERIAL PRIMARY KEY,
    album_id        INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
    media_file_id   INTEGER NOT NULL REFERENCES media_files(id) ON DELETE CASCADE,
    client_id       INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    status          VARCHAR(20) NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'selected', 'rejected')),
    client_note     TEXT,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (media_file_id, client_id)
);
CREATE INDEX IF NOT EXISTS idx_selections_album_status ON photo_selections(album_id, status);

-- 13. PORTFOLIO_ITEMS (Public portfolio work managed by Admin)
CREATE TABLE IF NOT EXISTS portfolio_items (
    id              SERIAL PRIMARY KEY,
    title           VARCHAR(255) NOT NULL,
    category        VARCHAR(100) NOT NULL,
    location        VARCHAR(200),
    description     TEXT,
    image_path      VARCHAR(1000) NOT NULL,
    thumbnail_path  VARCHAR(1000),
    is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
    is_approved     BOOLEAN NOT NULL DEFAULT TRUE,
    display_order   INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_portfolio_category ON portfolio_items(category, is_approved);

-- 14. YOUTUBE_VIDEOS (Public video gallery managed by Admin)
CREATE TABLE IF NOT EXISTS youtube_videos (
    id              SERIAL PRIMARY KEY,
    title           VARCHAR(255) NOT NULL,
    description     TEXT,
    youtube_url     VARCHAR(500) NOT NULL,
    youtube_video_id VARCHAR(50) NOT NULL,
    thumbnail_url   VARCHAR(500),
    category        VARCHAR(100) DEFAULT 'General',
    is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    display_order   INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_youtube_published ON youtube_videos(is_published, display_order);

-- 15. TESTIMONIALS (Real client testimonials added by Admin only)
CREATE TABLE IF NOT EXISTS testimonials (
    id              SERIAL PRIMARY KEY,
    client_name     VARCHAR(255) NOT NULL,
    event_type      VARCHAR(150),
    location        VARCHAR(150),
    quote           TEXT NOT NULL,
    rating          INTEGER CHECK (rating BETWEEN 1 AND 5),
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    display_order   INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. SITE_SETTINGS (CMS key-value settings: banners, about, contact display)
CREATE TABLE IF NOT EXISTS site_settings (
    id              SERIAL PRIMARY KEY,
    setting_key     VARCHAR(120) NOT NULL UNIQUE,
    setting_value   TEXT,
    setting_type    VARCHAR(30) DEFAULT 'text',
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. CONTACT_MESSAGES (Logged inquiries submitted via Contact Us)
CREATE TABLE IF NOT EXISTS contact_messages (
    id              SERIAL PRIMARY KEY,
    full_name       VARCHAR(255) NOT NULL,
    phone           VARCHAR(40) NOT NULL,
    email           VARCHAR(255),
    event_type      VARCHAR(150),
    event_date      VARCHAR(40),
    event_location  VARCHAR(300),
    message         TEXT NOT NULL,
    whatsapp_sent   BOOLEAN NOT NULL DEFAULT TRUE,
    status          VARCHAR(30) NOT NULL DEFAULT 'new'
                    CHECK (status IN ('new', 'contacted', 'converted', 'archived')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. NOTIFICATIONS (User notifications for client/admin updates)
CREATE TABLE IF NOT EXISTS notifications (
    id              SERIAL PRIMARY KEY,
    user_id         INTEGER REFERENCES users(id) ON DELETE CASCADE,
    title           VARCHAR(255) NOT NULL,
    message         TEXT NOT NULL,
    notification_type VARCHAR(50) DEFAULT 'info',
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);

-- 19. AUDIT_LOGS (Security & admin operation audit trail)
CREATE TABLE IF NOT EXISTS audit_logs (
    id              SERIAL PRIMARY KEY,
    user_id         INTEGER REFERENCES users(id) ON DELETE SET NULL,
    user_email      VARCHAR(255),
    action          VARCHAR(120) NOT NULL,
    entity_type     VARCHAR(80),
    entity_id       VARCHAR(80),
    details         TEXT,
    ip_address      VARCHAR(60),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
