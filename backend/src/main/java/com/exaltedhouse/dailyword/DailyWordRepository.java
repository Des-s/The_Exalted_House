package com.exaltedhouse.dailyword;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface DailyWordRepository extends JpaRepository<DailyWord, UUID>, JpaSpecificationExecutor<DailyWord> {

    Optional<DailyWord> findByWordDate(LocalDate date);

    Optional<DailyWord> findFirstByStatusAndWordDateLessThanEqualOrderByWordDateDesc(DailyWordStatus status, LocalDate date);

    boolean existsByWordDateAndIdNot(LocalDate date, UUID id);

    boolean existsByWordDate(LocalDate date);

    @Modifying
    @Query("""
        update DailyWord w set w.status = :published where w.status = :scheduled and w.wordDate <= :today
        """)
    int publishDue(LocalDate today, DailyWordStatus scheduled, DailyWordStatus published);

    List<DailyWord> findAllByIdIn(List<UUID> ids);
}
