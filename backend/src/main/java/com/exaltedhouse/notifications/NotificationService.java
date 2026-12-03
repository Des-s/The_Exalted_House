package com.exaltedhouse.notifications;

import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {

    private final JdbcTemplate jdbc;

    public NotificationService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void notifyUser(UUID userId, String title, String body) {
        if (userId == null) return;
        jdbc.update("INSERT INTO notifications (user_id, channel, title, body) VALUES (?, 'IN_APP', ?, ?)",
            userId, title, body);
    }

    public void notifyAllMembers(String title, String body) {
        jdbc.update("""
            INSERT INTO notifications (user_id, channel, title, body)
            SELECT id, 'IN_APP', ?, ? FROM users WHERE is_active
            """, title, body);
    }
}
