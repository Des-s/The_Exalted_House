package com.exaltedhouse.notifications;

import com.exaltedhouse.common.Web;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/me/notifications")
public class NotificationController {

    public record NotificationDto(UUID id, String title, String body, boolean read, Instant createdAt) {}

    private final JdbcTemplate jdbc;

    public NotificationController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public Map<String, Object> list(Authentication auth) {
        UUID me = Web.userId(auth);
        List<NotificationDto> items = jdbc.query("""
            SELECT id, title, body, is_read, created_at FROM notifications
            WHERE user_id = ? ORDER BY created_at DESC LIMIT 50
            """, (rs, i) -> new NotificationDto(rs.getObject("id", UUID.class), rs.getString("title"),
                rs.getString("body"), rs.getBoolean("is_read"), rs.getTimestamp("created_at").toInstant()), me);
        Integer unread = jdbc.queryForObject(
            "SELECT count(*) FROM notifications WHERE user_id = ? AND NOT is_read", Integer.class, me);
        return Map.of("items", items, "unread", unread == null ? 0 : unread);
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markRead(@PathVariable UUID id, Authentication auth) {
        jdbc.update("UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?", id, Web.userId(auth));
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/read-all")
    public ResponseEntity<Void> markAllRead(Authentication auth) {
        jdbc.update("UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND NOT is_read", Web.userId(auth));
        return ResponseEntity.noContent().build();
    }
}
