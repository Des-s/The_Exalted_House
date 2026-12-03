package com.exaltedhouse.donations;

import com.exaltedhouse.donations.GivingEnums.Category;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

/** A monthly gift charged by the payment provider (a Paystack plan + subscription). */
@Entity
@Table(name = "recurring_gifts")
public class RecurringGift {

    /** PENDING until the first payment creates the subscription; ACTIVE; CANCELLED. */
    public static final String PENDING = "PENDING", ACTIVE = "ACTIVE", CANCELLED = "CANCELLED";

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "member_id", nullable = false)
    private UUID memberId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "giving_category")
    private Category category;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false)
    private String currency = "GHS";

    @Column(nullable = false)
    private String email;

    @Column(name = "plan_code", nullable = false, unique = true)
    private String planCode;

    @Column(name = "subscription_code", unique = true)
    private String subscriptionCode;

    @Column(name = "email_token")
    private String emailToken;

    @Column(nullable = false)
    private String status = PENDING;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public UUID getId() { return id; }
    public UUID getMemberId() { return memberId; }
    public void setMemberId(UUID v) { this.memberId = v; }
    public Category getCategory() { return category; }
    public void setCategory(Category v) { this.category = v; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal v) { this.amount = v; }
    public String getCurrency() { return currency; }
    public void setCurrency(String v) { this.currency = v; }
    public String getEmail() { return email; }
    public void setEmail(String v) { this.email = v; }
    public String getPlanCode() { return planCode; }
    public void setPlanCode(String v) { this.planCode = v; }
    public String getSubscriptionCode() { return subscriptionCode; }
    public void setSubscriptionCode(String v) { this.subscriptionCode = v; }
    public String getEmailToken() { return emailToken; }
    public void setEmailToken(String v) { this.emailToken = v; }
    public String getStatus() { return status; }
    public void setStatus(String v) { this.status = v; }
    public Instant getCreatedAt() { return createdAt; }
}
