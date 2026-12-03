package com.exaltedhouse.prayer;

import com.exaltedhouse.audit.AuditService;
import com.exaltedhouse.common.PageResponse;
import com.exaltedhouse.common.Specs;
import com.exaltedhouse.common.Web;
import com.exaltedhouse.notifications.NotificationService;
import com.exaltedhouse.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/**
 * Prayer requests are private by default: only Pastor and Admin read them.
 * A request reaches the public prayer wall only if the person opted in AND leadership approved it.
 * Anonymous requests never reveal a name or contact details, not even to leadership.
 */
@RestController
public class PrayerController {

    public record SubmitRequest(
        @Size(max = 120) String name,
        @Email @Size(max = 200) String email,
        @NotBlank @Size(max = 2000) String description,
        boolean anonymous,
        boolean shareOnWall) {}

    public record StatusUpdate(@NotNull PrayerStatus status) {}

    /** What leadership sees. */
    public record StaffDto(UUID id, String name, String email, String description, boolean anonymous,
                           boolean shareOnWall, boolean fromMember, PrayerStatus status, Instant createdAt) {}

    /** What the submitter sees about their own requests. */
    public record OwnDto(UUID id, String description, boolean anonymous, boolean shareOnWall,
                         PrayerStatus status, Instant createdAt) {}

    /** What the public prayer wall shows. */
    public record WallDto(UUID id, String name, String description, PrayerStatus status, Instant createdAt) {}

    private final PrayerRequestRepository prayers;
    private final UserRepository users;
    private final NotificationService notifications;
    private final AuditService audit;

    public PrayerController(PrayerRequestRepository prayers, UserRepository users,
                            NotificationService notifications, AuditService audit) {
        this.prayers = prayers;
        this.users = users;
        this.notifications = notifications;
        this.audit = audit;
    }

    @PostMapping("/api/prayer-requests")
    @Transactional
    public ResponseEntity<OwnDto> submit(@Valid @RequestBody SubmitRequest req, Authentication auth) {
        Optional<UUID> userId = Web.optionalUserId(auth);
        PrayerRequest p = new PrayerRequest();
        p.setUserId(userId.orElse(null)); // kept so members can follow their own request, never shown to others
        p.setDescription(req.description().trim());
        p.setAnonymous(req.anonymous());
        p.setPrivateRequest(!req.shareOnWall());
        if (!req.anonymous()) {
            String name = Web.blankToNull(req.name());
            String email = Web.blankToNull(req.email());
            if (userId.isPresent()) {
                var u = users.findById(userId.get()).orElse(null);
                if (u != null) {
                    if (name == null) name = u.getFullName();
                    if (email == null) email = u.getEmail();
                }
            }
            p.setName(name);
            p.setEmail(email);
        }
        prayers.save(p);
        return ResponseEntity.status(HttpStatus.CREATED).body(own(p));
    }

    @GetMapping("/api/prayer-requests/wall")
    @Transactional(readOnly = true)
    public PageResponse<WallDto> wall(@RequestParam(defaultValue = "0") int page,
                                      @RequestParam(required = false) Integer size) {
        var result = prayers.findByPrivateRequestFalseAndStatusIn(
            List.of(PrayerStatus.APPROVED, PrayerStatus.PRAYED_FOR),
            PageRequest.of(Math.max(page, 0), Web.clampSize(size, 20, 50), Sort.by(Sort.Direction.DESC, "createdAt")));
        return PageResponse.of(result, p -> new WallDto(p.getId(),
            p.isAnonymous() || p.getName() == null ? "Anonymous" : p.getName().split(" ")[0],
            p.getDescription(), p.getStatus(), p.getCreatedAt()));
    }

    @GetMapping("/api/me/prayer-requests")
    @Transactional(readOnly = true)
    public List<OwnDto> mine(Authentication auth) {
        return prayers.findByUserIdOrderByCreatedAtDesc(Web.userId(auth)).stream().map(PrayerController::own).toList();
    }

    @GetMapping("/api/prayer-requests")
    @PreAuthorize("hasAnyRole('PASTOR','ADMIN')")
    @Transactional(readOnly = true)
    public PageResponse<StaffDto> list(@RequestParam(required = false) PrayerStatus status,
                                       @RequestParam(required = false) String q,
                                       @RequestParam(defaultValue = "0") int page,
                                       @RequestParam(required = false) Integer size) {
        var result = prayers.findAll(Specs.all(Specs.eq("status", status), Specs.search(q, "description")),
            PageRequest.of(Math.max(page, 0), Web.clampSize(size, 25, 100), Sort.by(Sort.Direction.DESC, "createdAt")));
        return PageResponse.of(result, p -> new StaffDto(p.getId(), p.isAnonymous() ? null : p.getName(),
            p.isAnonymous() ? null : p.getEmail(), p.getDescription(), p.isAnonymous(), !p.isPrivateRequest(),
            p.getUserId() != null && !p.isAnonymous(), p.getStatus(), p.getCreatedAt()));
    }

    @PutMapping("/api/prayer-requests/{id}/status")
    @PreAuthorize("hasAnyRole('PASTOR','ADMIN')")
    @Transactional
    public ResponseEntity<Void> setStatus(@PathVariable UUID id, @Valid @RequestBody StatusUpdate req,
                                          Authentication auth) {
        PrayerRequest p = prayers.findById(id).orElseThrow(() -> Web.notFound("Prayer request"));
        PrayerStatus old = p.getStatus();
        p.setStatus(req.status());
        p.setReviewedBy(Web.userId(auth));
        if (req.status() == PrayerStatus.PRAYED_FOR && old != PrayerStatus.PRAYED_FOR) {
            notifications.notifyUser(p.getUserId(), "We prayed for you",
                "Church leadership has prayed over your request. We are standing with you.");
        }
        audit.log("STATUS", "prayer_request", id, old + " -> " + req.status());
        return ResponseEntity.noContent().build();
    }

    private static OwnDto own(PrayerRequest p) {
        return new OwnDto(p.getId(), p.getDescription(), p.isAnonymous(), !p.isPrivateRequest(), p.getStatus(),
            p.getCreatedAt());
    }
}
