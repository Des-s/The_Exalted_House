package com.exaltedhouse.sermons;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface SermonRepository extends JpaRepository<Sermon, UUID>, JpaSpecificationExecutor<Sermon> {

    @Query("select distinct s.speaker from Sermon s where s.published = true order by s.speaker")
    List<String> speakers();
}
