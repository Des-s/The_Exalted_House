package com.exaltedhouse.dailyword;

import com.exaltedhouse.common.PageResponse;
import com.exaltedhouse.common.Web;
import com.exaltedhouse.dailyword.DailyWordService.WordDto;
import com.exaltedhouse.dailyword.DailyWordService.WordRequest;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
public class DailyWordController {

    private final DailyWordService service;

    public DailyWordController(DailyWordService service) {
        this.service = service;
    }

    private static boolean staff(Authentication auth) {
        return Web.hasAnyRole(auth, "PASTOR", "ADMIN");
    }

    @GetMapping("/api/daily-words/today")
    public ResponseEntity<WordDto> today(Authentication auth) {
        return service.today(Web.optionalUserId(auth)).map(ResponseEntity::ok)
            .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/api/daily-words")
    public PageResponse<WordDto> archive(@RequestParam(required = false) String q,
                                         @RequestParam(required = false) Integer year,
                                         @RequestParam(required = false) Integer month,
                                         @RequestParam(required = false) String book,
                                         @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                         @RequestParam(defaultValue = "0") int page,
                                         @RequestParam(required = false) Integer size,
                                         Authentication auth) {
        if (month != null && (month < 1 || month > 12)) throw Web.badRequest("Month must be 1 to 12");
        return service.archive(q, year, month, book, date, page, size, Web.optionalUserId(auth));
    }

    @GetMapping("/api/daily-words/date/{date}")
    public WordDto byDate(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date, Authentication auth) {
        return service.byDate(date, staff(auth), Web.optionalUserId(auth));
    }

    @GetMapping("/api/daily-words/manage")
    @PreAuthorize("hasAnyRole('PASTOR','ADMIN')")
    public PageResponse<WordDto> manage(@RequestParam(required = false) DailyWordStatus status,
                                        @RequestParam(required = false) String q,
                                        @RequestParam(defaultValue = "0") int page,
                                        @RequestParam(required = false) Integer size) {
        return service.manageList(status, q, page, size);
    }

    @GetMapping("/api/daily-words/{id}")
    public WordDto get(@PathVariable UUID id, Authentication auth) {
        return service.get(id, staff(auth), Web.optionalUserId(auth));
    }

    @PostMapping("/api/daily-words")
    @PreAuthorize("hasAnyRole('PASTOR','ADMIN')")
    public ResponseEntity<WordDto> create(@Valid @RequestBody WordRequest req, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req, Web.userId(auth)));
    }

    @PutMapping("/api/daily-words/{id}")
    @PreAuthorize("hasAnyRole('PASTOR','ADMIN')")
    public WordDto update(@PathVariable UUID id, @Valid @RequestBody WordRequest req) {
        return service.update(id, req);
    }

    @DeleteMapping("/api/daily-words/{id}")
    @PreAuthorize("hasAnyRole('PASTOR','ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/daily-words/{id}/save")
    public ResponseEntity<Void> save(@PathVariable UUID id, Authentication auth) {
        service.save(Web.userId(auth), id, true);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/daily-words/{id}/save")
    public ResponseEntity<Void> unsave(@PathVariable UUID id, Authentication auth) {
        service.save(Web.userId(auth), id, false);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/me/saved-words")
    public List<WordDto> saved(Authentication auth) {
        return service.saved(Web.userId(auth));
    }
}
