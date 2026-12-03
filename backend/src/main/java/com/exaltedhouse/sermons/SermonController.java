package com.exaltedhouse.sermons;

import com.exaltedhouse.audit.AuditService;
import com.exaltedhouse.common.PageResponse;
import com.exaltedhouse.common.Specs;
import com.exaltedhouse.common.Web;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/sermons")
public class SermonController {

    private static final String URL = "^$|^https?://.+";

    public record SermonRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 5000) String description,
        @NotBlank @Size(max = 120) String speaker,
        @NotNull LocalDate sermonDate,
        Short categoryId,
        @Size(max = 100) String bibleReference,
        @Pattern(regexp = URL, message = "must be a web link") @Size(max = 500) String videoUrl,
        @Pattern(regexp = URL, message = "must be a web link") @Size(max = 500) String audioUrl,
        @Pattern(regexp = URL, message = "must be a web link") @Size(max = 500) String thumbnailUrl,
        @Pattern(regexp = URL, message = "must be a web link") @Size(max = 500) String notesUrl,
        Boolean published) {}

    public record SermonDto(UUID id, String title, String description, String speaker, LocalDate sermonDate,
                            Short categoryId, String categoryName, String bibleReference, String videoUrl,
                            String audioUrl, String thumbnailUrl, String notesUrl, boolean published) {}

    public record CategoryDto(Short id, String name) {}

    private final SermonRepository sermons;
    private final SermonCategoryRepository categories;
    private final AuditService audit;

    public SermonController(SermonRepository sermons, SermonCategoryRepository categories, AuditService audit) {
        this.sermons = sermons;
        this.categories = categories;
        this.audit = audit;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public PageResponse<SermonDto> list(@RequestParam(required = false) String q,
                                        @RequestParam(required = false) Short categoryId,
                                        @RequestParam(required = false) String speaker,
                                        @RequestParam(defaultValue = "false") boolean manage,
                                        @RequestParam(defaultValue = "0") int page,
                                        @RequestParam(required = false) Integer size,
                                        Authentication auth) {
        boolean staff = manage && Web.hasAnyRole(auth, "ADMIN");
        Specification<Sermon> pub = staff ? null : Specs.eq("published", true);
        Specification<Sermon> cat = categoryId == null ? null
            : (r, qq, cb) -> cb.equal(r.get("category").get("id"), categoryId);
        var result = sermons.findAll(
            Specs.all(pub, cat, Specs.eq("speaker", speaker),
                Specs.search(q, "title", "description", "speaker", "bibleReference")),
            PageRequest.of(Math.max(page, 0), Web.clampSize(size, 12, 60),
                Sort.by(Sort.Order.desc("sermonDate"), Sort.Order.desc("createdAt"))));
        return PageResponse.of(result, SermonController::toDto);
    }

    @GetMapping("/categories")
    public List<CategoryDto> categories() {
        return categories.findAll(Sort.by("id")).stream().map(c -> new CategoryDto(c.getId(), c.getName())).toList();
    }

    @GetMapping("/speakers")
    public List<String> speakers() {
        return sermons.speakers();
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public SermonDto get(@PathVariable UUID id, Authentication auth) {
        Sermon s = sermons.findById(id).orElseThrow(() -> Web.notFound("Sermon"));
        if (!s.isPublished() && !Web.hasAnyRole(auth, "ADMIN")) throw Web.notFound("Sermon");
        return toDto(s);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<SermonDto> create(@Valid @RequestBody SermonRequest req, Authentication auth) {
        Sermon s = new Sermon();
        s.setCreatedBy(Web.userId(auth));
        apply(s, req);
        sermons.save(s);
        audit.log("CREATE", "sermon", s.getId(), s.getTitle());
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(s));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public SermonDto update(@PathVariable UUID id, @Valid @RequestBody SermonRequest req) {
        Sermon s = sermons.findById(id).orElseThrow(() -> Web.notFound("Sermon"));
        apply(s, req);
        audit.log("UPDATE", "sermon", id, s.getTitle());
        return toDto(s);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        Sermon s = sermons.findById(id).orElseThrow(() -> Web.notFound("Sermon"));
        sermons.delete(s);
        audit.log("DELETE", "sermon", id, s.getTitle());
        return ResponseEntity.noContent().build();
    }

    private void apply(Sermon s, SermonRequest r) {
        s.setTitle(r.title().trim());
        s.setDescription(Web.blankToNull(r.description()));
        s.setSpeaker(r.speaker().trim());
        s.setSermonDate(r.sermonDate());
        s.setCategory(r.categoryId() == null ? null
            : categories.findById(r.categoryId()).orElseThrow(() -> Web.badRequest("Unknown category")));
        s.setBibleReference(Web.blankToNull(r.bibleReference()));
        s.setVideoUrl(Web.blankToNull(r.videoUrl()));
        s.setAudioUrl(Web.blankToNull(r.audioUrl()));
        s.setThumbnailUrl(Web.blankToNull(r.thumbnailUrl()));
        s.setNotesUrl(Web.blankToNull(r.notesUrl()));
        s.setPublished(r.published() == null || r.published());
    }

    static SermonDto toDto(Sermon s) {
        return new SermonDto(s.getId(), s.getTitle(), s.getDescription(), s.getSpeaker(), s.getSermonDate(),
            s.getCategory() == null ? null : s.getCategory().getId(),
            s.getCategory() == null ? null : s.getCategory().getName(),
            s.getBibleReference(), s.getVideoUrl(), s.getAudioUrl(), s.getThumbnailUrl(), s.getNotesUrl(),
            s.isPublished());
    }
}
