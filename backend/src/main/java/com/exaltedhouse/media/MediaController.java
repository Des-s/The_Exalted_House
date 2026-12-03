package com.exaltedhouse.media;

import com.exaltedhouse.common.PageResponse;
import com.exaltedhouse.common.Web;
import com.exaltedhouse.media.MediaDtos.*;
import com.exaltedhouse.storage.StorageService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class MediaController {

    private final MediaService media;

    public MediaController(MediaService media) {
        this.media = media;
    }

    private static boolean staff(Authentication auth) {
        return Web.hasAnyRole(auth, "MEDIA", "ADMIN");
    }

    @GetMapping("/api/media/categories")
    public List<String> categories() {
        return MediaDtos.CATEGORIES;
    }

    /** Visitors see published albums. Media staff can pass manage=true to also see drafts and archived ones. */
    @GetMapping("/api/media/albums")
    public PageResponse<AlbumDto> albums(@RequestParam(required = false) String q,
                                         @RequestParam(required = false) String category,
                                         @RequestParam(required = false) AlbumStatus status,
                                         @RequestParam(defaultValue = "false") boolean manage,
                                         @RequestParam(defaultValue = "0") int page,
                                         @RequestParam(required = false) Integer size,
                                         Authentication auth) {
        return media.listAlbums(q, category, status, manage && staff(auth), page, size);
    }

    @GetMapping("/api/media/albums/{id}")
    public AlbumDetail album(@PathVariable UUID id, Authentication auth) {
        return media.getAlbum(id, staff(auth), Web.optionalUserId(auth));
    }

    @PostMapping("/api/media/albums")
    @PreAuthorize("hasAnyRole('MEDIA','ADMIN')")
    public ResponseEntity<AlbumDto> create(@Valid @RequestBody AlbumRequest req, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(media.createAlbum(req, Web.userId(auth)));
    }

    @PutMapping("/api/media/albums/{id}")
    @PreAuthorize("hasAnyRole('MEDIA','ADMIN')")
    public AlbumDto update(@PathVariable UUID id, @Valid @RequestBody AlbumRequest req) {
        return media.updateAlbum(id, req);
    }

    @DeleteMapping("/api/media/albums/{id}")
    @PreAuthorize("hasAnyRole('MEDIA','ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        media.deleteAlbum(id);
        return ResponseEntity.noContent().build();
    }

    /** Single or bulk upload: send one or more "files" parts. */
    @PostMapping(value = "/api/media/photos", consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('MEDIA','ADMIN')")
    public ResponseEntity<List<PhotoDto>> upload(@RequestParam UUID albumId,
                                                 @RequestParam("files") List<MultipartFile> files,
                                                 @RequestParam(required = false) String caption,
                                                 Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(media.upload(albumId, files, caption, Web.userId(auth)));
    }

    @GetMapping("/api/media/photos/latest")
    public List<PhotoDto> latest(@RequestParam(defaultValue = "8") int limit, Authentication auth) {
        return media.latest(limit, Web.optionalUserId(auth));
    }

    @GetMapping("/api/media/photos/{id}")
    public PhotoDto photo(@PathVariable UUID id, Authentication auth) {
        return media.getPhoto(id, staff(auth), Web.optionalUserId(auth));
    }

    @PutMapping("/api/media/photos/{id}")
    @PreAuthorize("hasAnyRole('MEDIA','ADMIN')")
    public PhotoDto caption(@PathVariable UUID id, @Valid @RequestBody CaptionRequest req) {
        return media.updateCaption(id, req.caption());
    }

    @PutMapping("/api/media/photos/{id}/cover")
    @PreAuthorize("hasAnyRole('MEDIA','ADMIN')")
    public ResponseEntity<Void> cover(@PathVariable UUID id) {
        media.setCover(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/media/photos/{id}")
    @PreAuthorize("hasAnyRole('MEDIA','ADMIN')")
    public ResponseEntity<Void> deletePhoto(@PathVariable UUID id) {
        media.deletePhoto(id);
        return ResponseEntity.noContent().build();
    }

    /** Members only. Counts the download and returns a URL for the chosen size (ORIGINAL, HIGH, OPTIMIZED). */
    @PostMapping("/api/media/photos/{id}/download")
    public Map<String, String> download(@PathVariable UUID id,
                                        @RequestParam(defaultValue = "ORIGINAL") StorageService.Tier tier,
                                        Authentication auth) {
        Web.userId(auth);
        return Map.of("url", media.download(id, tier, staff(auth)));
    }

    @PostMapping("/api/photos/{id}/favorite")
    public ResponseEntity<Void> favorite(@PathVariable UUID id, Authentication auth) {
        media.favorite(Web.userId(auth), id, true);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/photos/{id}/favorite")
    public ResponseEntity<Void> unfavorite(@PathVariable UUID id, Authentication auth) {
        media.favorite(Web.userId(auth), id, false);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/me/favorites")
    public List<PhotoDto> favorites(Authentication auth) {
        return media.favorites(Web.userId(auth));
    }

    @GetMapping("/api/media/stats")
    @PreAuthorize("hasAnyRole('MEDIA','ADMIN')")
    public Map<String, Object> stats() {
        return media.stats();
    }
}
