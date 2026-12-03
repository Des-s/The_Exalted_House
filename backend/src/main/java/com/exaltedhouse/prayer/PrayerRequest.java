package com.exaltedhouse.prayer;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "prayer_requests")
public class PrayerRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id")
    private UUID userId;

    private String name;
    private String email;

    @Column(nullable = false)
    private String description;

    @Column(name = "is_anonymous", nullable = false)
    private boolean anonymous;

    @Column(name = "is_private", nullable = false)
    private boolean privateRequest = true;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "prayer_status")
    private PrayerStatus status = PrayerStatus.PENDING;

    @Column(name = "reviewed_by")
    private UUID reviewedBy;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID v) { this.userId = v; }
    public String getName() { return name; }
    public void setName(String v) { this.name = v; }
    public String getEmail() { return email; }
    public void setEmail(String v) { this.email = v; }
    public String getDescription() { return description; }
    public void setDescription(String v) { this.description = v; }
    public boolean isAnonymous() { return anonymous; }
    public void setAnonymous(boolean v) { this.anonymous = v; }
    public boolean isPrivateRequest() { return privateRequest; }
    public void setPrivateRequest(boolean v) { this.privateRequest = v; }
    public PrayerStatus getStatus() { return status; }
    public void setStatus(PrayerStatus v) { this.status = v; }
    public void setReviewedBy(UUID v) { this.reviewedBy = v; }
    public Instant getCreatedAt() { return createdAt; }
}
