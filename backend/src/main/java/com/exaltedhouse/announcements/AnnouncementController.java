package com.exaltedhouse.announcements;

import com.exaltedhouse.announcements.Announcement.Status;
import com.exaltedhouse.audit.AuditService;
import com.exaltedhouse.common.PageResponse;
import com.exaltedhouse.common.Specs;
import com.exaltedhouse.common.Web;
import com.exaltedhouse.notifications.NotificationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/announcements")
public class AnnouncementController {

    public record AnnouncementRequest(
        @NotBlank @Size(max = 200) String title,
        @NotBlank @Size(max = 10000) String body,
        Status status,
        Instant publishAt) {}

    public record AnnouncementDto(UUID id, String title, String body, Status status, Instant publishAt,
                                  Instant createdAt) {}

    private final AnnouncementRepository announcements;
    private final NotificationService notifications;
    private final AuditService audit;

    public AnnouncementController(AnnouncementRepository announcements, NotificationService notifications,
                                  AuditService audit) {
        this.announcements = announcements;
        this.notifications = notifications;
        this.audit = audit;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public PageResponse<AnnouncementDto> list(@RequestParam(defaultValue = "false") boolean manage,
                                              @RequestParam(required = false) Status status,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(required = false) Integer size,
                                              Authentication auth) {
        var pageable = PageRequest.of(Math.max(page, 0), Web.clampSize(size, 10, 100));
        Status effective = manage && Web.hasAnyRole(auth, "ADMIN") ? status : Status.PUBLISHED;
        return PageResponse.of(
            announcements.findAll(Specs.all(Specs.eq("status", effective),
                Specs.orderByDescNullsLast("publishAt", "createdAt")), pageable),
            AnnouncementController::toDto);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<AnnouncementDto> create(@Valid @RequestBody AnnouncementRequest req, Authentication auth) {
        Announcement a = new Announcement();
        a.setCreatedBy(Web.userId(auth));
        apply(a, req);
        announcements.save(a);
        audit.log("CREATE", "announcement", a.getId(), a.getTitle() + " [" + a.getStatus() + "]");
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(a));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public AnnouncementDto update(@PathVariable UUID id, @Valid @RequestBody AnnouncementRequest req) {
        Announcement a = announcements.findById(id).orElseThrow(() -> Web.notFound("Announcement"));
        apply(a, req);
        audit.log("UPDATE", "announcement", id, a.getTitle() + " [" + a.getStatus() + "]");
        return toDto(a);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        Announcement a = announcements.findById(id).orElseThrow(() -> Web.notFound("Announcement"));
        announcements.delete(a);
        audit.log("DELETE", "announcement", id, a.getTitle());
        return ResponseEntity.noContent().build();
    }

    @Scheduled(cron = "0 * * * * *")
    @Transactional
    public void publishDue() {
        announcements.findByStatusAndPublishAtLessThanEqual(Status.SCHEDULED, Instant.now()).forEach(this::publish);
    }

    private void apply(Announcement a, AnnouncementRequest r) {
        Status before = a.getStatus();
        a.setTitle(r.title().trim());
        a.setBody(r.body().trim());
        Status s = r.status() == null ? Status.DRAFT : r.status();
        Instant now = Instant.now();
        if (s == Status.SCHEDULED && (r.publishAt() == null || !r.publishAt().isAfter(now))) s = Status.PUBLISHED;
        if (s == Status.PUBLISHED && r.publishAt() != null && r.publishAt().isAfter(now)) s = Status.SCHEDULED;
        a.setPublishAt(r.publishAt());
        a.setStatus(s);
        if (s == Status.PUBLISHED && before != Status.PUBLISHED) {
            a.setStatus(before); // let publish() do the transition and notifications
            publish(a);
        }
    }

    private void publish(Announcement a) {
        a.setStatus(Status.PUBLISHED);
        if (a.getPublishAt() == null || a.getPublishAt().isAfter(Instant.now())) a.setPublishAt(Instant.now());
        String body = a.getBody().length() > 280 ? a.getBody().substring(0, 277) + "..." : a.getBody();
        notifications.notifyAllMembers(a.getTitle(), body);
    }

    static AnnouncementDto toDto(Announcement a) {
        return new AnnouncementDto(a.getId(), a.getTitle(), a.getBody(), a.getStatus(), a.getPublishAt(),
            a.getCreatedAt());
    }
}
