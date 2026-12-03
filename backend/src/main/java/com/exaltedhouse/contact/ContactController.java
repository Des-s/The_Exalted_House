package com.exaltedhouse.contact;

import com.exaltedhouse.common.Web;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
public class ContactController {

    public record ContactRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Email @Size(max = 200) String email,
        @Size(max = 30) String phone,
        @Size(max = 200) String subject,
        @NotBlank @Size(max = 5000) String message) {}

    public record ContactMessage(UUID id, String name, String email, String phone, String subject, String message,
                                 boolean handled, Instant createdAt) {}

    private final JdbcTemplate jdbc;

    public ContactController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @PostMapping("/api/contact")
    public ResponseEntity<Void> submit(@Valid @RequestBody ContactRequest req) {
        jdbc.update("INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)",
            req.name().trim(), req.email().trim(), Web.blankToNull(req.phone()), Web.blankToNull(req.subject()),
            req.message().trim());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/admin/contact-messages")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> list(@RequestParam(defaultValue = "false") boolean includeHandled,
                                    @RequestParam(defaultValue = "0") int page) {
        List<ContactMessage> items = jdbc.query("""
            SELECT * FROM contact_messages WHERE (? OR NOT is_handled)
            ORDER BY created_at DESC LIMIT 50 OFFSET ?
            """, (rs, i) -> new ContactMessage(rs.getObject("id", UUID.class), rs.getString("name"),
                rs.getString("email"), rs.getString("phone"), rs.getString("subject"), rs.getString("message"),
                rs.getBoolean("is_handled"), rs.getTimestamp("created_at").toInstant()),
            includeHandled, Math.max(page, 0) * 50);
        return Map.of("items", items, "page", page);
    }

    @PutMapping("/api/admin/contact-messages/{id}/handled")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> handled(@PathVariable UUID id, @RequestParam(defaultValue = "true") boolean value) {
        jdbc.update("UPDATE contact_messages SET is_handled = ? WHERE id = ?", value, id);
        return ResponseEntity.noContent().build();
    }
}
