package com.exaltedhouse.events;

import com.exaltedhouse.common.PageResponse;
import com.exaltedhouse.common.Web;
import com.exaltedhouse.events.EventService.*;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
public class EventController {

    private final EventService service;

    public EventController(EventService service) {
        this.service = service;
    }

    @GetMapping("/api/events")
    public PageResponse<EventDto> list(@RequestParam(defaultValue = "false") boolean past,
                                       @RequestParam(required = false) String q,
                                       @RequestParam(required = false) UUID ministryId,
                                       @RequestParam(defaultValue = "0") int page,
                                       @RequestParam(required = false) Integer size,
                                       Authentication auth) {
        return service.list(past, q, ministryId, page, size, Web.optionalUserId(auth));
    }

    @GetMapping("/api/events/{id}")
    public EventDto get(@PathVariable UUID id, Authentication auth) {
        return service.get(id, Web.optionalUserId(auth));
    }

    @PostMapping("/api/events")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<EventDto> create(@Valid @RequestBody EventRequest req, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req, Web.userId(auth)));
    }

    @PutMapping("/api/events/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public EventDto update(@PathVariable UUID id, @Valid @RequestBody EventRequest req) {
        return service.update(id, req);
    }

    @DeleteMapping("/api/events/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/events/{id}/register")
    public EventDto register(@PathVariable UUID id, Authentication auth) {
        return service.register(id, Web.userId(auth));
    }

    @DeleteMapping("/api/events/{id}/register")
    public EventDto cancel(@PathVariable UUID id, Authentication auth) {
        return service.cancel(id, Web.userId(auth));
    }

    @GetMapping("/api/me/events")
    public List<EventDto> mine(Authentication auth) {
        return service.mine(Web.userId(auth));
    }

    @GetMapping("/api/admin/events/{id}/registrations")
    @PreAuthorize("hasRole('ADMIN')")
    public List<RegistrantDto> registrants(@PathVariable UUID id) {
        return service.registrants(id);
    }
}
