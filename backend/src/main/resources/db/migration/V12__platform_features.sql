-- Password reset
CREATE TABLE password_reset_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  TEXT NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    used        BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_password_reset_user ON password_reset_tokens(user_id);

-- Media: keep the storage id so files can be deleted from Cloudinary / disk
ALTER TABLE media_photos ADD COLUMN public_id TEXT;
CREATE INDEX idx_media_albums_status ON media_albums(status, event_date DESC);

-- Sermons: drafts are hidden from the public
ALTER TABLE sermons ADD COLUMN is_published BOOLEAN NOT NULL DEFAULT TRUE;

-- Events can belong to a ministry
ALTER TABLE events ADD COLUMN ministry_id UUID REFERENCES ministries(id) ON DELETE SET NULL;
CREATE INDEX idx_event_registrations_event ON event_registrations(event_id, status);

-- Prayer: contact email, and requests stay private unless the person opts in to the prayer wall
ALTER TABLE prayer_requests ADD COLUMN email TEXT;
ALTER TABLE prayer_requests ADD COLUMN is_private BOOLEAN NOT NULL DEFAULT TRUE;
CREATE INDEX idx_prayer_requests_user ON prayer_requests(user_id);

-- Giving: guest donor details, payment time, and provider-managed recurring gifts
CREATE TABLE recurring_gifts (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id          UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    category           giving_category NOT NULL,
    amount             NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    currency           TEXT NOT NULL DEFAULT 'GHS',
    email              TEXT NOT NULL,
    plan_code          TEXT NOT NULL UNIQUE,
    subscription_code  TEXT UNIQUE,
    email_token        TEXT,
    status             TEXT NOT NULL DEFAULT 'PENDING',
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_recurring_gifts_updated_at
    BEFORE UPDATE ON recurring_gifts
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE donations ADD COLUMN donor_name TEXT;
ALTER TABLE donations ADD COLUMN donor_email TEXT;
ALTER TABLE donations ADD COLUMN paid_at TIMESTAMPTZ;
ALTER TABLE donations ADD COLUMN recurring_gift_id UUID REFERENCES recurring_gifts(id) ON DELETE SET NULL;
ALTER TABLE donations ALTER COLUMN currency TYPE TEXT;

-- Contact form
CREATE TABLE contact_messages (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        TEXT NOT NULL,
    email       TEXT NOT NULL,
    phone       TEXT,
    subject     TEXT,
    message     TEXT NOT NULL,
    is_handled  BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Audit log of staff actions
CREATE TABLE audit_logs (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    action       TEXT NOT NULL,
    entity_type  TEXT NOT NULL,
    entity_id    TEXT,
    details      TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);

CREATE INDEX idx_announcements_status ON announcements(status, publish_at);
