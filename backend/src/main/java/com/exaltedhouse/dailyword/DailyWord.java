package com.exaltedhouse.dailyword;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "daily_words")
public class DailyWord {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "word_date", nullable = false, unique = true)
    private LocalDate wordDate;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private String quote;

    @Column(name = "bible_verse", nullable = false)
    private String bibleVerse;

    @Column(name = "bible_reference", nullable = false)
    private String bibleReference;

    private String devotional;
    private String author;

    @Column(name = "background_image")
    private String backgroundImage;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "daily_word_status")
    private DailyWordStatus status = DailyWordStatus.DRAFT;

    @Column(name = "created_by", nullable = false, updatable = false)
    private UUID createdBy;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public UUID getId() { return id; }
    public LocalDate getWordDate() { return wordDate; }
    public void setWordDate(LocalDate wordDate) { this.wordDate = wordDate; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getQuote() { return quote; }
    public void setQuote(String quote) { this.quote = quote; }
    public String getBibleVerse() { return bibleVerse; }
    public void setBibleVerse(String bibleVerse) { this.bibleVerse = bibleVerse; }
    public String getBibleReference() { return bibleReference; }
    public void setBibleReference(String bibleReference) { this.bibleReference = bibleReference; }
    public String getDevotional() { return devotional; }
    public void setDevotional(String devotional) { this.devotional = devotional; }
    public String getAuthor() { return author; }
    public void setAuthor(String author) { this.author = author; }
    public String getBackgroundImage() { return backgroundImage; }
    public void setBackgroundImage(String backgroundImage) { this.backgroundImage = backgroundImage; }
    public DailyWordStatus getStatus() { return status; }
    public void setStatus(DailyWordStatus status) { this.status = status; }
    public void setCreatedBy(UUID createdBy) { this.createdBy = createdBy; }
    public Instant getUpdatedAt() { return updatedAt; }
}
