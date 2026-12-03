CREATE TABLE sermon_categories (
    id    SMALLSERIAL PRIMARY KEY,
    name  TEXT NOT NULL UNIQUE
);

INSERT INTO sermon_categories (name) VALUES
    ('Sunday Sermon'), ('Bible Study'), ('Youth'), ('Conference'), ('Special Service');

CREATE TABLE sermons (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title            TEXT NOT NULL,
    description      TEXT,
    speaker          TEXT NOT NULL,
    sermon_date      DATE NOT NULL,
    category_id      SMALLINT REFERENCES sermon_categories(id) ON DELETE SET NULL,
    bible_reference  TEXT,
    video_url        TEXT,
    audio_url        TEXT,
    thumbnail_url    TEXT,
    notes_url        TEXT,
    created_by       UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_sermons_updated_at
    BEFORE UPDATE ON sermons
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX idx_sermons_date ON sermons(sermon_date DESC);