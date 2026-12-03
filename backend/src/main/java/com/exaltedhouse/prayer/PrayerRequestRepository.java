package com.exaltedhouse.prayer;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface PrayerRequestRepository extends JpaRepository<PrayerRequest, UUID>,
        JpaSpecificationExecutor<PrayerRequest> {

    List<PrayerRequest> findByUserIdOrderByCreatedAtDesc(UUID userId);

    Page<PrayerRequest> findByPrivateRequestFalseAndStatusIn(Collection<PrayerStatus> statuses, Pageable pageable);

    long countByStatus(PrayerStatus status);
}
