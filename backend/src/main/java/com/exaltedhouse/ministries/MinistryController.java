package com.exaltedhouse.ministries;

import com.exaltedhouse.audit.AuditService;
import com.exaltedhouse.common.Web;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** Ministry profiles. A ministry's linked events come from GET /api/events?ministryId=... */
@RestController
@RequestMapping("/api/ministries")
public class MinistryController {

    public record MinistryRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 5000) String description,
        @Size(max = 120) String leaderName,
        @Size(max = 200) String meetingTime,
        @Size(max = 500) String image) {}

    public record MinistryDto(UUID id, String name, String description, String leaderName, String meetingTime,
                              String image) {}

    private final MinistryRepository ministries;
    private final AuditService audit;

    public MinistryController(MinistryRepository ministries, AuditService audit) {
        this.ministries = ministries;
        this.audit = audit;
    }

    @GetMapping
    public List<MinistryDto> list() {
        return ministries.findAll(Sort.by("name")).stream().map(MinistryController::toDto).toList();
    }

    @GetMapping("/{id}")
    public MinistryDto get(@PathVariable UUID id) {
        return toDto(ministries.findById(id).orElseThrow(() -> Web.notFound("Ministry")));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<MinistryDto> create(@Valid @RequestBody MinistryRequest req) {
        Ministry m = new Ministry();
        apply(m, req);
        ministries.save(m);
        audit.log("CREATE", "ministry", m.getId(), m.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(m));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public MinistryDto update(@PathVariable UUID id, @Valid @RequestBody MinistryRequest req) {
        Ministry m = ministries.findById(id).orElseThrow(() -> Web.notFound("Ministry"));
        apply(m, req);
        audit.log("UPDATE", "ministry", id, m.getName());
        return toDto(m);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        Ministry m = ministries.findById(id).orElseThrow(() -> Web.notFound("Ministry"));
        ministries.delete(m);
        audit.log("DELETE", "ministry", id, m.getName());
        return ResponseEntity.noContent().build();
    }

    private static void apply(Ministry m, MinistryRequest r) {
        m.setName(r.name().trim());
        m.setDescription(Web.blankToNull(r.description()));
        m.setLeaderName(Web.blankToNull(r.leaderName()));
        m.setMeetingTime(Web.blankToNull(r.meetingTime()));
        m.setImage(Web.blankToNull(r.image()));
    }

    static MinistryDto toDto(Ministry m) {
        return new MinistryDto(m.getId(), m.getName(), m.getDescription(), m.getLeaderName(), m.getMeetingTime(),
            m.getImage());
    }
}
