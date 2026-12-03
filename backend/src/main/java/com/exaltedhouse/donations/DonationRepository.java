package com.exaltedhouse.donations;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface DonationRepository extends JpaRepository<Donation, UUID> {

    /** Locked so the webhook and the browser's verify call cannot both record the same payment. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from Donation d where d.providerReference = :ref")
    Optional<Donation> findByReferenceForUpdate(String ref);

    Optional<Donation> findByProviderReference(String ref);

    List<Donation> findByMemberIdOrderByCreatedAtDesc(UUID memberId);
}
