package com.exaltedhouse.events;

import com.exaltedhouse.audit.AuditService;
import com.exaltedhouse.common.PageResponse;
import com.exaltedhouse.common.Specs;
import com.exaltedhouse.common.Web;
import com.exaltedhouse.members.MemberLookup;
import com.exaltedhouse.members.MemberRepository;
import com.exaltedhouse.notifications.NotificationService;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EventService {

    public record EventRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 5000) String description,
        @Size(max = 300) String location,
        @NotNull Instant startDate,
        Instant endDate,
        boolean registrationRequired,
        @Min(1) Integer registrationLimit,
        @Size(max = 500) String image,
        UUID ministryId) {}

    public record EventDto(UUID id, String title, String description, String location, Instant startDate,
                           Instant endDate, boolean registrationRequired, Integer registrationLimit, String image,
                           UUID ministryId, long registeredCount, Integer spotsLeft, RegistrationStatus myStatus) {}

    public record RegistrantDto(UUID registrationId, String name, String email, String phone,
                                RegistrationStatus status, Instant registeredAt) {}

    private final EventRepository events;
    private final EventRegistrationRepository registrations;
    private final MemberLookup memberLookup;
    private final MemberRepository members;
    private final NotificationService notifications;
    private final JdbcTemplate jdbc;
    private final AuditService audit;

    public EventService(EventRepository events, EventRegistrationRepository registrations, MemberLookup memberLookup,
                        MemberRepository members, NotificationService notifications, JdbcTemplate jdbc,
                        AuditService audit) {
        this.events = events;
        this.registrations = registrations;
        this.memberLookup = memberLookup;
        this.members = members;
        this.notifications = notifications;
        this.jdbc = jdbc;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<EventDto> list(boolean past, String q, UUID ministryId, int page, Integer size,
                                       Optional<UUID> viewer) {
        Instant now = Instant.now();
        // An event counts as upcoming until it ends (or until it starts, if it has no end time)
        Specification<Event> when = (r, qq, cb) -> {
            var end = cb.coalesce(r.<Instant>get("endDate"), r.<Instant>get("startDate"));
            return past ? cb.lessThan(end, now) : cb.greaterThanOrEqualTo(end, now);
        };
        Page<Event> result = events.findAll(
            Specs.all(when, Specs.eq("ministryId", ministryId), Specs.search(q, "title", "description", "location")),
            PageRequest.of(Math.max(page, 0), Web.clampSize(size, 12, 60),
                past ? Sort.by(Sort.Direction.DESC, "startDate") : Sort.by(Sort.Direction.ASC, "startDate")));
        return PageResponse.of(result, decorate(result.getContent(), viewer));
    }

    @Transactional(readOnly = true)
    public EventDto get(UUID id, Optional<UUID> viewer) {
        Event e = events.findById(id).orElseThrow(() -> Web.notFound("Event"));
        return decorate(List.of(e), viewer).get(0);
    }

    @Transactional
    public EventDto create(EventRequest req, UUID userId) {
        Event e = new Event();
        e.setCreatedBy(userId);
        apply(e, req);
        events.save(e);
        audit.log("CREATE", "event", e.getId(), e.getTitle());
        return decorate(List.of(e), Optional.empty()).get(0);
    }

    @Transactional
    public EventDto update(UUID id, EventRequest req) {
        Event e = events.findForUpdate(id).orElseThrow(() -> Web.notFound("Event"));
        apply(e, req);
        audit.log("UPDATE", "event", id, e.getTitle());
        promoteWaitlist(e);
        return decorate(List.of(e), Optional.empty()).get(0);
    }

    @Transactional
    public void delete(UUID id) {
        Event e = events.findById(id).orElseThrow(() -> Web.notFound("Event"));
        events.delete(e);
        audit.log("DELETE", "event", id, e.getTitle());
    }

    /** Registers the member; when the event is full they join the waitlist instead. */
    @Transactional
    public EventDto register(UUID eventId, UUID userId) {
        Event e = events.findForUpdate(eventId).orElseThrow(() -> Web.notFound("Event"));
        Instant end = e.getEndDate() != null ? e.getEndDate() : e.getStartDate();
        if (end.isBefore(Instant.now())) throw Web.badRequest("This event has already taken place");
        UUID memberId = memberLookup.forUser(userId).getId();
        EventRegistration reg = registrations.findByEventIdAndMemberId(eventId, memberId).orElseGet(() -> {
            EventRegistration r = new EventRegistration();
            r.setEventId(eventId);
            r.setMemberId(memberId);
            r.setStatus(RegistrationStatus.CANCELLED);
            return r;
        });
        if (reg.getStatus() == RegistrationStatus.CANCELLED) {
            boolean full = e.getRegistrationLimit() != null
                && registrations.countByEventIdAndStatus(eventId, RegistrationStatus.REGISTERED) >= e.getRegistrationLimit();
            reg.setStatus(full ? RegistrationStatus.WAITLISTED : RegistrationStatus.REGISTERED);
            reg.setRegisteredAt(Instant.now());
            registrations.saveAndFlush(reg);
            notifications.notifyUser(userId, full ? "You're on the waitlist" : "You're registered",
                (full ? "The event is full, so we've added you to the waitlist for " : "See you at ")
                    + e.getTitle() + ".");
        }
        return decorate(List.of(e), Optional.of(userId)).get(0);
    }

    @Transactional
    public EventDto cancel(UUID eventId, UUID userId) {
        Event e = events.findForUpdate(eventId).orElseThrow(() -> Web.notFound("Event"));
        UUID memberId = memberLookup.forUser(userId).getId();
        registrations.findByEventIdAndMemberId(eventId, memberId)
            .ifPresent(r -> r.setStatus(RegistrationStatus.CANCELLED));
        registrations.flush();
        promoteWaitlist(e);
        return decorate(List.of(e), Optional.of(userId)).get(0);
    }

    @Transactional(readOnly = true)
    public List<EventDto> mine(UUID userId) {
        return members.findByUserId(userId).map(m -> {
            List<UUID> ids = registrations.findByMemberIdAndStatusNot(m.getId(), RegistrationStatus.CANCELLED)
                .stream().map(EventRegistration::getEventId).toList();
            List<Event> list = events.findAllById(ids).stream()
                .sorted(Comparator.comparing(Event::getStartDate).reversed()).toList();
            return decorate(list, Optional.of(userId));
        }).orElse(List.of());
    }

    @Transactional(readOnly = true)
    public List<RegistrantDto> registrants(UUID eventId) {
        if (!events.existsById(eventId)) throw Web.notFound("Event");
        return jdbc.query("""
            SELECT r.id, u.first_name || ' ' || u.last_name AS name, u.email, u.phone, r.status, r.registered_at
            FROM event_registrations r JOIN members m ON m.id = r.member_id JOIN users u ON u.id = m.user_id
            WHERE r.event_id = ? AND r.status <> 'CANCELLED'
            ORDER BY r.status, r.registered_at
            """, (rs, i) -> new RegistrantDto(rs.getObject("id", UUID.class), rs.getString("name"),
                rs.getString("email"), rs.getString("phone"), RegistrationStatus.valueOf(rs.getString("status")),
                rs.getTimestamp("registered_at").toInstant()), eventId);
    }

    /** Fills free places from the waitlist, oldest first. Call with the event row locked. */
    private void promoteWaitlist(Event e) {
        if (e.getRegistrationLimit() == null) {
            registrations.findByEventIdAndStatus(e.getId(), RegistrationStatus.WAITLISTED).forEach(r -> promote(r, e));
            return;
        }
        long taken = registrations.countByEventIdAndStatus(e.getId(), RegistrationStatus.REGISTERED);
        while (taken < e.getRegistrationLimit()) {
            Optional<EventRegistration> next = registrations
                .findFirstByEventIdAndStatusOrderByRegisteredAtAsc(e.getId(), RegistrationStatus.WAITLISTED);
            if (next.isEmpty()) break;
            promote(next.get(), e);
            registrations.flush();
            taken++;
        }
    }

    private void promote(EventRegistration r, Event e) {
        r.setStatus(RegistrationStatus.REGISTERED);
        members.findById(r.getMemberId()).ifPresent(m -> notifications.notifyUser(m.getUser().getId(),
            "A place opened up", "You've moved off the waitlist and are now registered for " + e.getTitle() + "."));
    }

    private void apply(Event e, EventRequest r) {
        if (r.endDate() != null && r.endDate().isBefore(r.startDate())) {
            throw Web.badRequest("The event must end after it starts");
        }
        e.setTitle(r.title().trim());
        e.setDescription(Web.blankToNull(r.description()));
        e.setLocation(Web.blankToNull(r.location()));
        e.setStartDate(r.startDate());
        e.setEndDate(r.endDate());
        e.setRegistrationRequired(r.registrationRequired());
        e.setRegistrationLimit(r.registrationRequired() ? r.registrationLimit() : null);
        e.setImage(Web.blankToNull(r.image()));
        e.setMinistryId(r.ministryId());
    }

    private List<EventDto> decorate(List<Event> list, Optional<UUID> viewer) {
        if (list.isEmpty()) return List.of();
        List<UUID> ids = list.stream().map(Event::getId).toList();
        Map<UUID, Long> counts = new HashMap<>();
        for (Object[] row : registrations.countByStatus(ids, RegistrationStatus.REGISTERED)) counts.put((UUID) row[0], (Long) row[1]);
        Map<UUID, RegistrationStatus> mine = viewer.flatMap(members::findByUserId)
            .map(m -> registrations.findByMemberIdAndEventIdIn(m.getId(), ids).stream()
                .collect(Collectors.toMap(EventRegistration::getEventId, EventRegistration::getStatus)))
            .orElse(Map.of());
        return list.stream().map(e -> {
            long c = counts.getOrDefault(e.getId(), 0L);
            Integer left = e.getRegistrationLimit() == null ? null : (int) Math.max(0, e.getRegistrationLimit() - c);
            RegistrationStatus my = mine.get(e.getId());
            return new EventDto(e.getId(), e.getTitle(), e.getDescription(), e.getLocation(), e.getStartDate(),
                e.getEndDate(), e.isRegistrationRequired(), e.getRegistrationLimit(), e.getImage(), e.getMinistryId(),
                c, left, my == RegistrationStatus.CANCELLED ? null : my);
        }).toList();
    }
}
