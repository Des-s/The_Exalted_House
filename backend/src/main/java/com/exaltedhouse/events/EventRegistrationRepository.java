package com.exaltedhouse.events;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface EventRegistrationRepository extends JpaRepository<EventRegistration, UUID> {

    Optional<EventRegistration> findByEventIdAndMemberId(UUID eventId, UUID memberId);

    long countByEventIdAndStatus(UUID eventId, RegistrationStatus status);

    Optional<EventRegistration> findFirstByEventIdAndStatusOrderByRegisteredAtAsc(UUID eventId, RegistrationStatus status);

    List<EventRegistration> findByEventIdAndStatus(UUID eventId, RegistrationStatus status);

    @Query("""
        select r.eventId, count(r) from EventRegistration r
        where r.eventId in :ids and r.status = :status group by r.eventId
        """)
    List<Object[]> countByStatus(Collection<UUID> ids, RegistrationStatus status);

    List<EventRegistration> findByMemberIdAndEventIdIn(UUID memberId, Collection<UUID> eventIds);

    List<EventRegistration> findByMemberIdAndStatusNot(UUID memberId, RegistrationStatus status);
}
