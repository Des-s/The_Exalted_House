package com.exaltedhouse.ministries;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "ministries")
public class Ministry {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String name;

    private String description;

    @Column(name = "leader_name")
    private String leaderName;

    @Column(name = "meeting_time")
    private String meetingTime;

    private String image;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public UUID getId() { return id; }
    public String getName() { return name; }
    public void setName(String v) { this.name = v; }
    public String getDescription() { return description; }
    public void setDescription(String v) { this.description = v; }
    public String getLeaderName() { return leaderName; }
    public void setLeaderName(String v) { this.leaderName = v; }
    public String getMeetingTime() { return meetingTime; }
    public void setMeetingTime(String v) { this.meetingTime = v; }
    public String getImage() { return image; }
    public void setImage(String v) { this.image = v; }
}
