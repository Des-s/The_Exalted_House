package com.exaltedhouse.media;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface PhotoRepository extends JpaRepository<Photo, UUID> {

    List<Photo> findByAlbumIdOrderByCreatedAtAsc(UUID albumId);

    @Query("select p.albumId, count(p) from Photo p where p.albumId in :ids group by p.albumId")
    List<Object[]> countByAlbum(Collection<UUID> ids);

    @Query("""
        select p from Photo p, Album a where a.id = p.albumId and a.status = :status order by p.createdAt desc
        """)
    List<Photo> latestPublished(AlbumStatus status, Pageable pageable);

    @Query("select p from Photo p order by p.downloadCount desc")
    List<Photo> mostDownloaded(Pageable pageable);

    @Modifying
    @Query("update Photo p set p.downloadCount = p.downloadCount + 1 where p.id = :id")
    void incrementDownloads(UUID id);
}
