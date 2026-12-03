CREATE TABLE daily_words (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    word_date         DATE NOT NULL UNIQUE,
    title             TEXT NOT NULL,
    quote             TEXT NOT NULL,
    bible_verse       TEXT NOT NULL,
    bible_reference   TEXT NOT NULL,
    devotional        TEXT,
    author            TEXT,
    background_image  TEXT,
    status            daily_word_status NOT NULL DEFAULT 'DRAFT',
    created_by        UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_daily_words_updated_at
    BEFORE UPDATE ON daily_words
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX idx_daily_words_status_date ON daily_words(status, word_date);

CREATE TABLE daily_word_saves (
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    daily_word_id UUID NOT NULL REFERENCES daily_words(id) ON DELETE CASCADE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, daily_word_id)
);