package com.exaltedhouse.donations;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecurringGiftRepository extends JpaRepository<RecurringGift, UUID> {

    Optional<RecurringGift> findByPlanCode(String planCode);

    Optional<RecurringGift> findBySubscriptionCode(String code);

    List<RecurringGift> findByMemberIdOrderByCreatedAtDesc(UUID memberId);
}
