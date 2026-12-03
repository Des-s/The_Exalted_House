package com.exaltedhouse.donations;

import com.exaltedhouse.donations.GivingEnums.Category;
import com.exaltedhouse.donations.GivingEnums.Method;
import com.exaltedhouse.donations.GivingEnums.Status;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "donations")
public class Donation {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** Null for guest gifts. */
    @Column(name = "member_id")
    private UUID memberId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "giving_category")
    private Category category;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false)
    private String currency = "GHS";

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "payment_method", nullable = false, columnDefinition = "giving_method")
    private Method paymentMethod;

    @Column(name = "provider_reference", unique = true)
    private String providerReference;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "giving_status")
    private Status status = Status.PENDING;

    @Column(name = "is_recurring", nullable = false)
    private boolean recurring;

    @Column(name = "receipt_url")
    private String receiptUrl;

    @Column(name = "donor_name")
    private String donorName;

    @Column(name = "donor_email")
    private String donorEmail;

    @Column(name = "paid_at")
    private Instant paidAt;

    @Column(name = "recurring_gift_id")
    private UUID recurringGiftId;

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
    public Method getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(Method v) { this.paymentMethod = v; }
    public String getProviderReference() { return providerReference; }
    public void setProviderReference(String v) { this.providerReference = v; }
    public Status getStatus() { return status; }
    public void setStatus(Status v) { this.status = v; }
    public boolean isRecurring() { return recurring; }
    public void setRecurring(boolean v) { this.recurring = v; }
    public String getDonorName() { return donorName; }
    public void setDonorName(String v) { this.donorName = v; }
    public String getDonorEmail() { return donorEmail; }
    public void setDonorEmail(String v) { this.donorEmail = v; }
    public Instant getPaidAt() { return paidAt; }
    public void setPaidAt(Instant v) { this.paidAt = v; }
    public UUID getRecurringGiftId() { return recurringGiftId; }
    public void setRecurringGiftId(UUID v) { this.recurringGiftId = v; }
    public Instant getCreatedAt() { return createdAt; }
}
