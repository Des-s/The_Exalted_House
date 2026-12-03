package com.exaltedhouse.media;

import com.exaltedhouse.audit.AuditService;
import com.exaltedhouse.common.PageResponse;
import com.exaltedhouse.common.Specs;
import com.exaltedhouse.common.Web;
import com.exaltedhouse.media.MediaDtos.*;
import com.exaltedhouse.storage.StorageService;
import com.exaltedhouse.storage.StoredFile;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class MediaService {

    private final AlbumRepository albums;
    private final PhotoRepository photos;
    private final StorageService storage;
    private final JdbcTemplate jdbc;
    private final AuditService audit;

    public MediaService(AlbumRepository albums, PhotoRepository photos, StorageService storage, JdbcTemplate jdbc,
                        AuditService audit) {
        this.albums = albums;
        this.photos = photos;
        this.storage = storage;
        this.jdbc = jdbc;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<AlbumDto> listAlbums(String q, String category, AlbumStatus status, boolean staff, int page, Integer size) {
        AlbumStatus effective = staff ? status : AlbumStatus.PUBLISHED;
        Page<Album> result = albums.findAll(
            Specs.all(Specs.search(q, "title", "description"), Specs.eq("category", category), Specs.eq("status", effective),
                Specs.orderByDescNullsLast("eventDate", "createdAt")),
            PageRequest.of(Math.max(page, 0), Web.clampSize(size, 24, 100)));
        Map<UUID, Long> counts = counts(result.getContent().stream().map(Album::getId).toList());
        return PageResponse.of(result, a -> toDto(a, counts.getOrDefault(a.getId(), 0L)));
    }

    @Transactional(readOnly = true)
    public AlbumDetail getAlbum(UUID id, boolean staff, Optional<UUID> viewer) {
        Album a = visibleAlbum(id, staff);
        List<Photo> list = photos.findByAlbumIdOrderByCreatedAtAsc(id);
        Set<UUID> favs = favoritesAmong(viewer, list);
        return new AlbumDetail(toDto(a, list.size()), list.stream().map(p -> toDto(p, favs.contains(p.getId()))).toList());
    }

    @Transactional
    public AlbumDto createAlbum(AlbumRequest req, UUID userId) {
        Album a = new Album();
        a.setCreatedBy(userId);
        apply(a, req);
        albums.save(a);
        audit.log("CREATE", "album", a.getId(), a.getTitle());
        return toDto(a, 0);
    }

    @Transactional
    public AlbumDto updateAlbum(UUID id, AlbumRequest req) {
        Album a = albums.findById(id).orElseThrow(() -> Web.notFound("Album"));
        apply(a, req);
        audit.log("UPDATE", "album", id, a.getTitle() + " [" + a.getStatus() + "]");
        return toDto(a, counts(List.of(id)).getOrDefault(id, 0L));
    }

    @Transactional
    public void deleteAlbum(UUID id) {
        Album a = albums.findById(id).orElseThrow(() -> Web.notFound("Album"));
        List<Photo> list = photos.findByAlbumIdOrderByCreatedAtAsc(id);
        albums.delete(a); // photos cascade in the database
        list.forEach(p -> storage.delete(p.getPublicId()));
        audit.log("DELETE", "album", id, a.getTitle() + " (" + list.size() + " photos)");
    }

    @Transactional
    public List<PhotoDto> upload(UUID albumId, List<MultipartFile> files, String caption, UUID userId) {
        Album a = albums.findById(albumId).orElseThrow(() -> Web.notFound("Album"));
        if (files == null || files.isEmpty()) throw Web.badRequest("Choose at least one photo");
        if (files.size() > 50) throw Web.badRequest("Upload at most 50 photos at a time");
        List<PhotoDto> out = new ArrayList<>();
        for (MultipartFile f : files) {
            StoredFile s = storage.store(f, "albums");
            Photo p = new Photo();
            p.setAlbumId(albumId);
            p.setFilename(s.originalName() == null ? "photo" : s.originalName());
            p.setUrl(s.url());
            p.setThumbnailUrl(s.thumbnailUrl());
            p.setPublicId(s.publicId());
            p.setCaption(Web.blankToNull(caption));
            p.setUploadedBy(userId);
            photos.save(p);
            if (a.getCoverPhoto() == null) a.setCoverPhoto(s.thumbnailUrl());
            out.add(toDto(p, false));
        }
        audit.log("UPLOAD", "album", albumId, out.size() + " photo(s)");
        return out;
    }

    @Transactional
    public PhotoDto updateCaption(UUID id, String caption) {
        Photo p = photos.findById(id).orElseThrow(() -> Web.notFound("Photo"));
        p.setCaption(Web.blankToNull(caption));
        return toDto(p, false);
    }

    @Transactional
    public void setCover(UUID photoId) {
        Photo p = photos.findById(photoId).orElseThrow(() -> Web.notFound("Photo"));
        albums.findById(p.getAlbumId()).ifPresent(a -> a.setCoverPhoto(p.getThumbnailUrl()));
    }

    @Transactional
    public void deletePhoto(UUID id) {
        Photo p = photos.findById(id).orElseThrow(() -> Web.notFound("Photo"));
        photos.delete(p);
        albums.findById(p.getAlbumId()).ifPresent(a -> {
            if (p.getThumbnailUrl().equals(a.getCoverPhoto())) a.setCoverPhoto(null);
        });
        storage.delete(p.getPublicId());
        audit.log("DELETE", "photo", id, p.getFilename());
    }

    @Transactional(readOnly = true)
    public PhotoDto getPhoto(UUID id, boolean staff, Optional<UUID> viewer) {
        Photo p = photos.findById(id).orElseThrow(() -> Web.notFound("Photo"));
        visibleAlbum(p.getAlbumId(), staff);
        return toDto(p, !favoritesAmong(viewer, List.of(p)).isEmpty());
    }

    @Transactional(readOnly = true)
    public List<PhotoDto> latest(int limit, Optional<UUID> viewer) {
        List<Photo> list = photos.latestPublished(AlbumStatus.PUBLISHED, PageRequest.of(0, Math.min(Math.max(limit, 1), 48)));
        Set<UUID> favs = favoritesAmong(viewer, list);
        return list.stream().map(p -> toDto(p, favs.contains(p.getId()))).toList();
    }

    @Transactional
    public String download(UUID id, StorageService.Tier tier, boolean staff) {
        Photo p = photos.findById(id).orElseThrow(() -> Web.notFound("Photo"));
        visibleAlbum(p.getAlbumId(), staff);
        photos.incrementDownloads(id);
        return storage.downloadUrl(p.getUrl(), tier);
    }

    public void favorite(UUID userId, UUID photoId, boolean on) {
        if (on) {
            if (!photos.existsById(photoId)) throw Web.notFound("Photo");
            jdbc.update("INSERT INTO photo_favorites (user_id, photo_id) VALUES (?, ?) ON CONFLICT DO NOTHING", userId, photoId);
        } else {
            jdbc.update("DELETE FROM photo_favorites WHERE user_id = ? AND photo_id = ?", userId, photoId);
        }
    }

    @Transactional(readOnly = true)
    public List<PhotoDto> favorites(UUID userId) {
        List<UUID> ids = jdbc.queryForList("""
            SELECT f.photo_id FROM photo_favorites f
            JOIN media_photos p ON p.id = f.photo_id JOIN media_albums a ON a.id = p.album_id
            WHERE f.user_id = ? AND a.status = 'PUBLISHED' ORDER BY f.created_at DESC
            """, UUID.class, userId);
        Map<UUID, Photo> byId = photos.findAllById(ids).stream().collect(Collectors.toMap(Photo::getId, p -> p));
        return ids.stream().map(byId::get).filter(Objects::nonNull).map(p -> toDto(p, true)).toList();
    }

    public Map<String, Object> stats() {
        Map<String, Object> m = new LinkedHashMap<>(jdbc.queryForMap("""
            SELECT (SELECT count(*) FROM media_albums) AS albums,
                   (SELECT count(*) FROM media_albums WHERE status = 'PUBLISHED') AS published_albums,
                   (SELECT count(*) FROM media_photos) AS photos,
                   (SELECT coalesce(sum(download_count), 0) FROM media_photos) AS downloads,
                   (SELECT count(*) FROM photo_favorites) AS favorites
            """));
        m.put("mostDownloaded", photos.mostDownloaded(PageRequest.of(0, 8)).stream().map(p -> toDto(p, false)).toList());
        return m;
    }

    private Album visibleAlbum(UUID id, boolean staff) {
        Album a = albums.findById(id).orElseThrow(() -> Web.notFound("Album"));
        if (!staff && a.getStatus() != AlbumStatus.PUBLISHED) throw Web.notFound("Album");
        return a;
    }

    private void apply(Album a, AlbumRequest req) {
        if (!MediaDtos.CATEGORIES.contains(req.category())) throw Web.badRequest("Unknown category");
        a.setTitle(req.title().trim());
        a.setDescription(Web.blankToNull(req.description()));
        a.setEventDate(req.eventDate());
        a.setCategory(req.category());
        if (req.coverPhoto() != null) a.setCoverPhoto(Web.blankToNull(req.coverPhoto()));
        if (req.status() != null) a.setStatus(req.status());
    }

    private Map<UUID, Long> counts(List<UUID> ids) {
        if (ids.isEmpty()) return Map.of();
        Map<UUID, Long> m = new HashMap<>();
        for (Object[] row : photos.countByAlbum(ids)) m.put((UUID) row[0], (Long) row[1]);
        return m;
    }

    private Set<UUID> favoritesAmong(Optional<UUID> viewer, List<Photo> list) {
        if (viewer.isEmpty() || list.isEmpty()) return Set.of();
        UUID[] ids = list.stream().map(Photo::getId).toArray(UUID[]::new);
        return new HashSet<>(jdbc.query(con -> {
            var ps = con.prepareStatement("SELECT photo_id FROM photo_favorites WHERE user_id = ? AND photo_id = ANY(?)");
            ps.setObject(1, viewer.get());
            ps.setArray(2, con.createArrayOf("uuid", ids));
            return ps;
        }, (rs, i) -> rs.getObject(1, UUID.class)));
    }

    static AlbumDto toDto(Album a, long count) {
        return new AlbumDto(a.getId(), a.getTitle(), a.getDescription(), a.getEventDate(), a.getCategory(),
            a.getCoverPhoto(), a.getStatus(), count, a.getCreatedAt());
    }

    static PhotoDto toDto(Photo p, boolean fav) {
        return new PhotoDto(p.getId(), p.getAlbumId(), p.getFilename(), p.getUrl(), p.getThumbnailUrl(), p.getCaption(),
            p.getDownloadCount(), fav, p.getCreatedAt());
    }
}
