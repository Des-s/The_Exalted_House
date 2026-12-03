package com.exaltedhouse.media;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class MediaDtos {

    private MediaDtos() {}

    public static final List<String> CATEGORIES = List.of("Sunday Service", "Conference", "Youth", "Women", "Men",
        "Outreach", "Evangelism", "Christmas", "Easter", "Anniversary", "Other");

    public record AlbumRequest(
        @NotBlank @Size(max = 150) String title,
        @Size(max = 2000) String description,
        LocalDate eventDate,
        @NotBlank String category,
        String coverPhoto,
        AlbumStatus status) {}

    public record AlbumDto(UUID id, String title, String description, LocalDate eventDate, String category,
                           String coverPhoto, AlbumStatus status, long photoCount, Instant createdAt) {}

    public record PhotoDto(UUID id, UUID albumId, String filename, String url, String thumbnailUrl, String caption,
                           int downloadCount, boolean favorited, Instant createdAt) {}

    public record AlbumDetail(AlbumDto album, List<PhotoDto> photos) {}

    public record CaptionRequest(@Size(max = 500) String caption) {}
}
