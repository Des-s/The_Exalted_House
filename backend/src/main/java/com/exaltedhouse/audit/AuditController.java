package com.exaltedhouse.audit;

import com.exaltedhouse.common.Web;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@PreAuthorize("hasRole('ADMIN')")
public class AuditController {

    public record AuditEntry(String actor, String action, String entityType, String entityId, String details, Instant createdAt) {}

    private final JdbcTemplate jdbc;

    public AuditController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/api/admin/audit-logs")
    public Map<String, Object> list(@RequestParam(defaultValue = "0") int page, @RequestParam(required = false) Integer size) {
        int s = Web.clampSize(size, 50, 200);
        List<AuditEntry> items = jdbc.query("""
            SELECT coalesce(u.first_name || ' ' || u.last_name, 'System') AS actor,
                   a.action, a.entity_type, a.entity_id, a.details, a.created_at
            FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id
            ORDER BY a.created_at DESC LIMIT ? OFFSET ?
            """, (rs, i) -> new AuditEntry(rs.getString("actor"), rs.getString("action"), rs.getString("entity_type"),
                rs.getString("entity_id"), rs.getString("details"), rs.getTimestamp("created_at").toInstant()),
            s, Math.max(page, 0) * s);
        return Map.of("items", items, "page", page, "size", s);
    }
}
