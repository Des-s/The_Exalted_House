package com.exaltedhouse.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Per-IP, per-minute limits on the endpoints most open to abuse (login guessing, spam forms).
 * In-memory: fine for a single backend instance. Use a shared store (e.g. Redis) if you scale out.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RateLimitFilter extends OncePerRequestFilter {

    private record Rule(String method, String path, int perMinute) {}

    private static final Rule[] RULES = {
        new Rule("POST", "/api/auth/login", 10),
        new Rule("POST", "/api/auth/register", 5),
        new Rule("POST", "/api/auth/forgot-password", 5),
        new Rule("POST", "/api/auth/reset-password", 10),
        new Rule("POST", "/api/prayer-requests", 5),
        new Rule("POST", "/api/contact", 5),
        new Rule("POST", "/api/giving/initiate", 10),
    };

    private final Map<String, AtomicInteger> counters = new ConcurrentHashMap<>();
    private volatile long window = System.currentTimeMillis() / 60_000;

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        long now = System.currentTimeMillis() / 60_000;
        if (now != window) {
            window = now;
            counters.clear();
        }
        for (Rule r : RULES) {
            if (r.method.equals(req.getMethod()) && r.path.equals(req.getRequestURI())) {
                String key = r.path + "|" + req.getRemoteAddr();
                if (counters.computeIfAbsent(key, k -> new AtomicInteger()).incrementAndGet() > r.perMinute) {
                    res.setStatus(429);
                    res.setHeader("Retry-After", "60");
                    res.setContentType("application/json");
                    res.getWriter().write("{\"status\":429,\"message\":\"Too many attempts. Please wait a minute and try again.\"}");
                    return;
                }
                break;
            }
        }
        chain.doFilter(req, res);
    }

    @Scheduled(fixedRate = 300_000)
    void sweep() {
        if (counters.size() > 50_000) counters.clear();
    }
}
