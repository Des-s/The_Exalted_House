package com.exaltedhouse.donations;

import com.exaltedhouse.common.Web;
import com.exaltedhouse.donations.GivingEnums.Category;
import com.exaltedhouse.donations.GivingService.*;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
public class GivingController {

    public record CategoryDto(String value, String label) {}

    private final GivingService giving;
    private final JdbcTemplate jdbc;
    private final ZoneId zone;

    public GivingController(GivingService giving, JdbcTemplate jdbc, com.exaltedhouse.common.AppTime time) {
        this.giving = giving;
        this.jdbc = jdbc;
        this.zone = time.zone();
    }

    @GetMapping("/api/giving/categories")
    public Map<String, Object> categories() {
        return Map.of(
            "enabled", giving.configured(),
            "categories", Arrays.stream(Category.values()).map(c -> new CategoryDto(c.name(), c.label)).toList());
    }

    @PostMapping("/api/giving/initiate")
    public InitiateResponse initiate(@RequestBody InitiateRequest req, Authentication auth) {
        return giving.initiate(req, Web.optionalUserId(auth));
    }

    @GetMapping("/api/giving/verify/{reference}")
    public Map<String, Object> verify(@PathVariable String reference) {
        DonationDto d = giving.verify(reference);
        // Public endpoint: only what the thank-you page needs, nothing about the donor
        return Map.of("status", d.status(), "amount", d.amount(), "currency", d.currency(),
            "category", d.categoryLabel(), "reference", d.reference());
    }

    @PostMapping("/api/giving/webhook")
    public ResponseEntity<Void> webhook(@RequestBody String body,
                                        @RequestHeader(value = "x-paystack-signature", required = false) String sig) {
        giving.handleWebhook(body, sig);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/api/me/giving-history")
    public Map<String, Object> history(Authentication auth) {
        UUID me = Web.userId(auth);
        return Map.of("gifts", giving.history(me), "recurring", giving.recurringGifts(me));
    }

    @GetMapping("/api/me/giving/{id}/receipt")
    public ResponseEntity<byte[]> receipt(@PathVariable UUID id, Authentication auth) {
        byte[] pdf = giving.receipt(Web.userId(auth), id);
        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"exalted-house-receipt.pdf\"")
            .body(pdf);
    }

    @DeleteMapping("/api/me/recurring-gifts/{id}")
    public ResponseEntity<Void> cancelRecurring(@PathVariable UUID id, Authentication auth) {
        giving.cancelRecurring(Web.userId(auth), id);
        return ResponseEntity.noContent().build();
    }

    /** Aggregates only: totals by category, method and month. No individual donor is listed. */
    @GetMapping("/api/admin/giving/reports")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> report(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate end = to == null ? LocalDate.now(zone) : to;
        LocalDate start = from == null ? end.withDayOfYear(1) : from;
        if (start.isAfter(end)) throw Web.badRequest("The start date must be before the end date");
        var fromTs = java.sql.Timestamp.from(start.atStartOfDay(zone).toInstant());
        var toTs = java.sql.Timestamp.from(end.plusDays(1).atStartOfDay(zone).toInstant());
        String where = " FROM donations WHERE status = 'SUCCESSFUL' AND paid_at >= ? AND paid_at < ? ";
        Map<String, Object> totals = jdbc.queryForMap(
            "SELECT coalesce(sum(amount), 0) AS total, count(*) AS count, count(DISTINCT member_id) AS givers" + where,
            fromTs, toTs);
        List<Map<String, Object>> byCategory = jdbc.queryForList(
            "SELECT category::text AS category, sum(amount) AS total, count(*) AS count" + where
                + "GROUP BY category ORDER BY total DESC", fromTs, toTs);
        byCategory.forEach(r -> r.put("label", Category.valueOf((String) r.get("category")).label));
        List<Map<String, Object>> byMethod = jdbc.queryForList(
            "SELECT payment_method::text AS method, sum(amount) AS total, count(*) AS count" + where
                + "GROUP BY payment_method ORDER BY total DESC", fromTs, toTs);
        List<Map<String, Object>> byMonth = jdbc.queryForList(
            "SELECT to_char(paid_at AT TIME ZONE ?, 'YYYY-MM') AS month, sum(amount) AS total, count(*) AS count"
                + where + "GROUP BY 1 ORDER BY 1", zone.getId(), fromTs, toTs);
        Integer activeRecurring = jdbc.queryForObject(
            "SELECT count(*) FROM recurring_gifts WHERE status = 'ACTIVE'", Integer.class);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("from", start);
        out.put("to", end);
        out.put("currency", "GHS");
        out.put("totals", totals);
        out.put("byCategory", byCategory);
        out.put("byMethod", byMethod);
        out.put("byMonth", byMonth);
        out.put("activeRecurring", activeRecurring);
        return out;
    }
}
