package com.exaltedhouse.admin;

import com.exaltedhouse.common.AppTime;
import java.sql.Timestamp;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AdminStatsController {

    private final JdbcTemplate jdbc;
    private final AppTime time;

    public AdminStatsController(JdbcTemplate jdbc, AppTime time) {
        this.jdbc = jdbc;
        this.time = time;
    }

    @GetMapping("/api/admin/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> stats() {
        Timestamp monthStart = Timestamp.from(time.today().withDayOfMonth(1).atStartOfDay(time.zone()).toInstant());
        Map<String, Object> m = new LinkedHashMap<>(jdbc.queryForMap("""
            SELECT (SELECT count(*) FROM users WHERE is_active) AS members,
                   (SELECT count(*) FROM users WHERE created_at >= ?) AS new_members_this_month,
                   (SELECT count(*) FROM media_albums) AS albums,
                   (SELECT count(*) FROM media_photos) AS photos,
                   (SELECT coalesce(sum(download_count), 0) FROM media_photos) AS photo_downloads,
                   (SELECT count(*) FROM sermons) AS sermons,
                   (SELECT count(*) FROM events WHERE coalesce(end_date, start_date) >= now()) AS upcoming_events,
                   (SELECT count(*) FROM daily_words WHERE status = 'PUBLISHED') AS daily_words_published,
                   (SELECT count(*) FROM daily_words WHERE status = 'SCHEDULED') AS daily_words_scheduled,
                   (SELECT count(*) FROM prayer_requests WHERE status = 'PENDING') AS pending_prayer_requests,
                   (SELECT count(*) FROM contact_messages WHERE NOT is_handled) AS unhandled_messages,
                   (SELECT coalesce(sum(amount), 0) FROM donations WHERE status = 'SUCCESSFUL' AND paid_at >= ?)
                       AS giving_this_month,
                   (SELECT coalesce(sum(amount), 0) FROM donations WHERE status = 'SUCCESSFUL') AS giving_all_time
            """, monthStart, monthStart));
        m.put("givingThisMonthByCategory", jdbc.queryForList("""
            SELECT category::text AS category, sum(amount) AS total FROM donations
            WHERE status = 'SUCCESSFUL' AND paid_at >= ? GROUP BY category ORDER BY total DESC
            """, monthStart));
        return m;
    }
}
