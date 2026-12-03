CREATE TABLE prayer_requests (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID REFERENCES users(id) ON DELETE SET NULL,
    name          TEXT,
    description   TEXT NOT NULL,
    is_anonymous  BOOLEAN NOT NULL DEFAULT FALSE,
    status        prayer_status NOT NULL DEFAULT 'PENDING',
    reviewed_by   UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_prayer_requests_updated_at
    BEFORE UPDATE ON prayer_requests
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX idx_prayer_requests_status ON prayer_requests(status);