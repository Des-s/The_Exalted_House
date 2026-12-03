package com.exaltedhouse.sermons;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "sermons")
public class Sermon {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String title;

    private String description;

    @Column(nullable = false)
    private String speaker;

    @Column(name = "sermon_date", nullable = false)
    private LocalDate sermonDate;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "category_id")
    private SermonCategory category;

    @Column(name = "bible_reference")
    private String bibleReference;

    @Column(name = "video_url")
    private String videoUrl;

    @Column(name = "audio_url")
    private String audioUrl;

    @Column(name = "thumbnail_url")
    private String thumbnailUrl;

    @Column(name = "notes_url")
    private String notesUrl;

    @Column(name = "is_published", nullable = false)
    private boolean published = true;

    @Column(name = "created_by", nullable = false, updatable = false)
    private UUID createdBy;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public UUID getId() { return id; }
    public String getTitle() { return title; }
    public void setTitle(String v) { this.title = v; }
    public String getDescription() { return description; }
    public void setDescription(String v) { this.description = v; }
    public String getSpeaker() { return speaker; }
    public void setSpeaker(String v) { this.speaker = v; }
    public LocalDate getSermonDate() { return sermonDate; }
    public void setSermonDate(LocalDate v) { this.sermonDate = v; }
    public SermonCategory getCategory() { return category; }
    public void setCategory(SermonCategory v) { this.category = v; }
    public String getBibleReference() { return bibleReference; }
    public void setBibleReference(String v) { this.bibleReference = v; }
    public String getVideoUrl() { return videoUrl; }
    public void setVideoUrl(String v) { this.videoUrl = v; }
    public String getAudioUrl() { return audioUrl; }
    public void setAudioUrl(String v) { this.audioUrl = v; }
    public String getThumbnailUrl() { return thumbnailUrl; }
    public void setThumbnailUrl(String v) { this.thumbnailUrl = v; }
    public String getNotesUrl() { return notesUrl; }
    public void setNotesUrl(String v) { this.notesUrl = v; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean v) { this.published = v; }
    public void setCreatedBy(UUID v) { this.createdBy = v; }
    public Instant getCreatedAt() { return createdAt; }
}
