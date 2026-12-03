package com.exaltedhouse.announcements;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface AnnouncementRepository extends JpaRepository<Announcement, UUID>,
        JpaSpecificationExecutor<Announcement> {

    List<Announcement> findByStatusAndPublishAtLessThanEqual(Announcement.Status status, Instant now);
}
