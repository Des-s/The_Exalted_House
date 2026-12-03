package com.exaltedhouse.members;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface MemberRepository extends JpaRepository<Member, UUID> {

    @Query("select m from Member m where m.user.id = :userId")
    Optional<Member> findByUserId(UUID userId);
}
