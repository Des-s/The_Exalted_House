package com.exaltedhouse.audit;

import com.exaltedhouse.common.Web;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

/** Records who changed what. Called from staff actions (create, update, delete, role changes, payments). */
@Service
public class AuditService {

    private final JdbcTemplate jdbc;

    public AuditService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void log(String action, String entityType, Object entityId, String details) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        UUID actor = Web.optionalUserId(auth).orElse(null);
        jdbc.update("INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)",
            actor, action, entityType, entityId == null ? null : entityId.toString(), details);
    }
}
