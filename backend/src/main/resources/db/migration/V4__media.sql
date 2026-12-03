CREATE TABLE media_albums (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title         TEXT NOT NULL,
    description   TEXT,
    event_date    DATE,
    category      TEXT NOT NULL,
    cover_photo   TEXT,
    status        album_status NOT NULL DEFAULT 'DRAFT',
    created_by    UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_media_albums_updated_at
    BEFORE UPDATE ON media_albums
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE media_photos (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    album_id       UUID NOT NULL REFERENCES media_albums(id) ON DELETE CASCADE,
    filename       TEXT NOT NULL,
    url            TEXT NOT NULL,
    thumbnail_url  TEXT NOT NULL,
    caption        TEXT,
    uploaded_by    UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    download_count INTEGER NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_media_photos_updated_at
    BEFORE UPDATE ON media_photos
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX idx_media_photos_album ON media_photos(album_id);

CREATE TABLE photo_favorites (
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    photo_id    UUID NOT NULL REFERENCES media_photos(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, photo_id)
);