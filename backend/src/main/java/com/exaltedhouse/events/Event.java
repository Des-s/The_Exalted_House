package com.exaltedhouse.events;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "events")
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String title;

    private String description;
    private String location;

    @Column(name = "start_date", nullable = false)
    private Instant startDate;

    @Column(name = "end_date")
    private Instant endDate;

    @Column(name = "registration_required", nullable = false)
    private boolean registrationRequired;

    @Column(name = "registration_limit")
    private Integer registrationLimit;

    private String image;

    @Column(name = "ministry_id")
    private UUID ministryId;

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
    public String getLocation() { return location; }
    public void setLocation(String v) { this.location = v; }
    public Instant getStartDate() { return startDate; }
    public void setStartDate(Instant v) { this.startDate = v; }
    public Instant getEndDate() { return endDate; }
    public void setEndDate(Instant v) { this.endDate = v; }
    public boolean isRegistrationRequired() { return registrationRequired; }
    public void setRegistrationRequired(boolean v) { this.registrationRequired = v; }
    public Integer getRegistrationLimit() { return registrationLimit; }
    public void setRegistrationLimit(Integer v) { this.registrationLimit = v; }
    public String getImage() { return image; }
    public void setImage(String v) { this.image = v; }
    public UUID getMinistryId() { return ministryId; }
    public void setMinistryId(UUID v) { this.ministryId = v; }
    public void setCreatedBy(UUID v) { this.createdBy = v; }
}
