CREATE TABLE donations (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id           UUID REFERENCES members(id) ON DELETE SET NULL,
    category            giving_category NOT NULL,
    amount              NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    currency            CHAR(3) NOT NULL DEFAULT 'GHS',
    payment_method      giving_method NOT NULL,
    provider_reference  TEXT UNIQUE,
    status              giving_status NOT NULL DEFAULT 'PENDING',
    is_recurring        BOOLEAN NOT NULL DEFAULT FALSE,
    receipt_url         TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_donations_updated_at
    BEFORE UPDATE ON donations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX idx_donations_member ON donations(member_id);
CREATE INDEX idx_donations_status ON donations(status);
CREATE INDEX idx_donations_category_created ON donations(category, created_at);