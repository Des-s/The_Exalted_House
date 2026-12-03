package com.exaltedhouse.dailyword;

import com.exaltedhouse.audit.AuditService;
import com.exaltedhouse.common.AppTime;
import com.exaltedhouse.common.PageResponse;
import com.exaltedhouse.common.Specs;
import com.exaltedhouse.common.Web;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DailyWordService {

    private static final Logger log = LoggerFactory.getLogger(DailyWordService.class);

    public record WordRequest(
        @NotNull LocalDate wordDate,
        @NotBlank @Size(max = 150) String title,
        @NotBlank @Size(max = 1000) String quote,
        @NotBlank @Size(max = 2000) String bibleVerse,
        @NotBlank @Size(max = 100) String bibleReference,
        @Size(max = 10000) String devotional,
        @Size(max = 120) String author,
        @Size(max = 500) String backgroundImage,
        DailyWordStatus status) {}

    public record WordDto(UUID id, LocalDate wordDate, String title, String quote, String bibleVerse,
                          String bibleReference, String devotional, String author, String backgroundImage,
                          DailyWordStatus status, boolean saved, Instant updatedAt) {}

    private final DailyWordRepository words;
    private final JdbcTemplate jdbc;
    private final AppTime time;
    private final AuditService audit;

    public DailyWordService(DailyWordRepository words, JdbcTemplate jdbc, AppTime time, AuditService audit) {
        this.words = words;
        this.jdbc = jdbc;
        this.time = time;
        this.audit = audit;
    }

    /** Scheduled words go live at midnight church time, so nobody has to be awake to publish. */
    @Scheduled(cron = "0 0 0 * * *", zone = "${app.timezone}")
    @Scheduled(cron = "0 */15 * * * *")
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void publishDue() {
        int n = words.publishDue(time.today(), DailyWordStatus.SCHEDULED, DailyWordStatus.PUBLISHED);
        if (n > 0) log.info("Published {} scheduled Daily Word(s)", n);
    }

    @Transactional(readOnly = true)
    public Optional<WordDto> today(Optional<UUID> viewer) {
        return words.findFirstByStatusAndWordDateLessThanEqualOrderByWordDateDesc(DailyWordStatus.PUBLISHED, time.today())
            .map(w -> toDto(w, viewer));
    }

    @Transactional(readOnly = true)
    public PageResponse<WordDto> archive(String q, Integer year, Integer month, String book, LocalDate date,
                                         int page, Integer size, Optional<UUID> viewer) {
        LocalDate today = time.today();
        Specification<DailyWord> live = (r, qq, cb) -> cb.and(
            cb.equal(r.get("status"), DailyWordStatus.PUBLISHED),
            cb.lessThanOrEqualTo(r.get("wordDate"), today));
        Specification<DailyWord> range = null;
        if (date != null) {
            range = Specs.eq("wordDate", date);
        } else if (year != null) {
            LocalDate from = month == null ? LocalDate.of(year, 1, 1) : LocalDate.of(year, month, 1);
            LocalDate to = month == null ? from.plusYears(1) : from.plusMonths(1);
            range = (r, qq, cb) -> cb.and(cb.greaterThanOrEqualTo(r.get("wordDate"), from), cb.lessThan(r.get("wordDate"), to));
        }
        Specification<DailyWord> byBook = book == null || book.isBlank() ? null
            : (r, qq, cb) -> cb.like(cb.lower(r.get("bibleReference")), book.trim().toLowerCase() + " %");
        Page<DailyWord> result = words.findAll(
            Specs.all(live, range, byBook, Specs.search(q, "title", "quote", "bibleVerse", "bibleReference", "devotional", "author")),
            PageRequest.of(Math.max(page, 0), Web.clampSize(size, 12, 60), Sort.by(Sort.Direction.DESC, "wordDate")));
        Set<UUID> saved = savedAmong(viewer, result.getContent());
        return PageResponse.of(result, w -> toDto(w, saved.contains(w.getId())));
    }

    @Transactional(readOnly = true)
    public WordDto byDate(LocalDate date, boolean staff, Optional<UUID> viewer) {
        DailyWord w = words.findByWordDate(date).orElseThrow(() -> Web.notFound("Daily Word"));
        return toDto(visible(w, staff), viewer);
    }

    @Transactional(readOnly = true)
    public WordDto get(UUID id, boolean staff, Optional<UUID> viewer) {
        DailyWord w = words.findById(id).orElseThrow(() -> Web.notFound("Daily Word"));
        return toDto(visible(w, staff), viewer);
    }

    @Transactional(readOnly = true)
    public PageResponse<WordDto> manageList(DailyWordStatus status, String q, int page, Integer size) {
        Page<DailyWord> result = words.findAll(
            Specs.all(Specs.eq("status", status), Specs.search(q, "title", "quote", "bibleReference")),
            PageRequest.of(Math.max(page, 0), Web.clampSize(size, 30, 100), Sort.by(Sort.Direction.DESC, "wordDate")));
        return PageResponse.of(result, w -> toDto(w, false));
    }

    @Transactional
    public WordDto create(WordRequest req, UUID userId) {
        if (words.existsByWordDate(req.wordDate())) throw Web.conflict("There is already a Daily Word for " + req.wordDate());
        DailyWord w = new DailyWord();
        w.setCreatedBy(userId);
        apply(w, req);
        words.save(w);
        audit.log("CREATE", "daily_word", w.getId(), w.getWordDate() + " [" + w.getStatus() + "]");
        return toDto(w, false);
    }

    @Transactional
    public WordDto update(UUID id, WordRequest req) {
        DailyWord w = words.findById(id).orElseThrow(() -> Web.notFound("Daily Word"));
        if (words.existsByWordDateAndIdNot(req.wordDate(), id)) {
            throw Web.conflict("There is already a Daily Word for " + req.wordDate());
        }
        apply(w, req);
        audit.log("UPDATE", "daily_word", id, w.getWordDate() + " [" + w.getStatus() + "]");
        return toDto(w, false);
    }

    @Transactional
    public void delete(UUID id) {
        DailyWord w = words.findById(id).orElseThrow(() -> Web.notFound("Daily Word"));
        words.delete(w);
        audit.log("DELETE", "daily_word", id, w.getWordDate().toString());
    }

    public void save(UUID userId, UUID wordId, boolean on) {
        if (on) {
            if (!words.existsById(wordId)) throw Web.notFound("Daily Word");
            jdbc.update("INSERT INTO daily_word_saves (user_id, daily_word_id) VALUES (?, ?) ON CONFLICT DO NOTHING", userId, wordId);
        } else {
            jdbc.update("DELETE FROM daily_word_saves WHERE user_id = ? AND daily_word_id = ?", userId, wordId);
        }
    }

    @Transactional(readOnly = true)
    public List<WordDto> saved(UUID userId) {
        List<UUID> ids = jdbc.queryForList("""
            SELECT s.daily_word_id FROM daily_word_saves s JOIN daily_words w ON w.id = s.daily_word_id
            WHERE s.user_id = ? AND w.status = 'PUBLISHED' ORDER BY w.word_date DESC
            """, UUID.class, userId);
        Map<UUID, DailyWord> byId = words.findAllByIdIn(ids).stream().collect(Collectors.toMap(DailyWord::getId, w -> w));
        return ids.stream().map(byId::get).filter(Objects::nonNull).map(w -> toDto(w, true)).toList();
    }

    /** Publishing a future date schedules it; scheduling today or a past date publishes it now. */
    private void apply(DailyWord w, WordRequest req) {
        w.setWordDate(req.wordDate());
        w.setTitle(req.title().trim());
        w.setQuote(req.quote().trim());
        w.setBibleVerse(req.bibleVerse().trim());
        w.setBibleReference(req.bibleReference().trim());
        w.setDevotional(Web.blankToNull(req.devotional()));
        w.setAuthor(Web.blankToNull(req.author()));
        w.setBackgroundImage(Web.blankToNull(req.backgroundImage()));
        DailyWordStatus s = req.status() == null ? DailyWordStatus.DRAFT : req.status();
        boolean future = req.wordDate().isAfter(time.today());
        if (s == DailyWordStatus.PUBLISHED && future) s = DailyWordStatus.SCHEDULED;
        if (s == DailyWordStatus.SCHEDULED && !future) s = DailyWordStatus.PUBLISHED;
        w.setStatus(s);
    }

    private DailyWord visible(DailyWord w, boolean staff) {
        if (!staff && (w.getStatus() != DailyWordStatus.PUBLISHED || w.getWordDate().isAfter(time.today()))) {
            throw Web.notFound("Daily Word");
        }
        return w;
    }

    private WordDto toDto(DailyWord w, Optional<UUID> viewer) {
        return toDto(w, !savedAmong(viewer, List.of(w)).isEmpty());
    }

    private Set<UUID> savedAmong(Optional<UUID> viewer, List<DailyWord> list) {
        if (viewer.isEmpty() || list.isEmpty()) return Set.of();
        UUID[] ids = list.stream().map(DailyWord::getId).toArray(UUID[]::new);
        return new HashSet<>(jdbc.query(con -> {
            var ps = con.prepareStatement("SELECT daily_word_id FROM daily_word_saves WHERE user_id = ? AND daily_word_id = ANY(?)");
            ps.setObject(1, viewer.get());
            ps.setArray(2, con.createArrayOf("uuid", ids));
            return ps;
        }, (rs, i) -> rs.getObject(1, UUID.class)));
    }

    static WordDto toDto(DailyWord w, boolean saved) {
        return new WordDto(w.getId(), w.getWordDate(), w.getTitle(), w.getQuote(), w.getBibleVerse(), w.getBibleReference(),
            w.getDevotional(), w.getAuthor(), w.getBackgroundImage(), w.getStatus(), saved, w.getUpdatedAt());
    }
}
