package com.exaltedhouse.donations;

import com.exaltedhouse.audit.AuditService;
import com.exaltedhouse.common.AppTime;
import com.exaltedhouse.common.Web;
import com.exaltedhouse.donations.GivingEnums.Category;
import com.exaltedhouse.donations.GivingEnums.Method;
import com.exaltedhouse.donations.GivingEnums.Status;
import com.exaltedhouse.members.Member;
import com.exaltedhouse.members.MemberLookup;
import com.exaltedhouse.members.MemberRepository;
import com.exaltedhouse.notifications.EmailService;
import com.exaltedhouse.notifications.NotificationService;
import com.exaltedhouse.users.User;
import com.exaltedhouse.users.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.Instant;
import java.util.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Giving flow: initiate -> provider checkout -> webhook (or return-page verify) -> backend asks the
 * provider to confirm -> record -> receipt. A browser "success" is never treated as proof of payment.
 */
@Service
public class GivingService {

    private static final Logger log = LoggerFactory.getLogger(GivingService.class);

    public record InitiateRequest(Category category, BigDecimal amount, Method method, boolean recurring,
                                  String email, String name) {}

    public record InitiateResponse(String authorizationUrl, String reference) {}

    public record DonationDto(UUID id, Category category, String categoryLabel, BigDecimal amount, String currency,
                              Method paymentMethod, String reference, Status status, boolean recurring,
                              Instant paidAt, Instant createdAt) {}

    public record RecurringDto(UUID id, Category category, String categoryLabel, BigDecimal amount, String currency,
                               String status, Instant createdAt) {}

    private final DonationRepository donations;
    private final RecurringGiftRepository recurring;
    private final PaystackClient paystack;
    private final MemberLookup memberLookup;
    private final MemberRepository members;
    private final UserRepository users;
    private final EmailService email;
    private final NotificationService notifications;
    private final AuditService audit;
    private final AppTime time;
    private final ObjectMapper json;
    private final String currency;
    private final String frontendUrl;

    public GivingService(DonationRepository donations, RecurringGiftRepository recurring, PaystackClient paystack,
                         MemberLookup memberLookup, MemberRepository members, UserRepository users,
                         EmailService email, NotificationService notifications, AuditService audit, AppTime time,
                         ObjectMapper json, @Value("${app.paystack.currency}") String currency,
                         @Value("${app.frontend-url}") String frontendUrl) {
        this.donations = donations;
        this.recurring = recurring;
        this.paystack = paystack;
        this.memberLookup = memberLookup;
        this.members = members;
        this.users = users;
        this.email = email;
        this.notifications = notifications;
        this.audit = audit;
        this.time = time;
        this.json = json;
        this.currency = currency;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
    }

    public boolean configured() {
        return paystack.configured();
    }

    @Transactional
    public InitiateResponse initiate(InitiateRequest req, Optional<UUID> userId) {
        if (req.category() == null || req.method() == null) throw Web.badRequest("Choose a category and payment method");
        if (req.amount() == null || req.amount().scale() > 2
            || req.amount().compareTo(BigDecimal.ONE) < 0 || req.amount().compareTo(new BigDecimal("1000000")) > 0) {
            throw Web.badRequest("Enter an amount between 1 and 1,000,000");
        }
        if (!paystack.configured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Online giving is not set up yet. Please give in person this week.");
        }
        User user = userId.flatMap(users::findById).orElse(null);
        String payerEmail = user != null ? user.getEmail() : Web.blankToNull(req.email());
        if (payerEmail == null || !payerEmail.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw Web.badRequest("Enter a valid email address for your receipt");
        }
        if (req.recurring() && user == null) throw Web.badRequest("Log in to set up a monthly gift");

        String reference = "EH-" + UUID.randomUUID().toString().replace("-", "").substring(0, 20).toUpperCase();
        Donation d = new Donation();
        d.setCategory(req.category());
        d.setAmount(req.amount());
        d.setCurrency(currency);
        d.setPaymentMethod(req.method());
        d.setProviderReference(reference);
        d.setRecurring(req.recurring());
        d.setDonorEmail(payerEmail);
        d.setDonorName(user != null ? user.getFullName() : Web.blankToNull(req.name()));

        String planCode = null;
        if (user != null) {
            Member m = memberLookup.forUser(user.getId());
            d.setMemberId(m.getId());
            if (req.recurring()) {
                planCode = paystack.createMonthlyPlan(
                    "Exalted House monthly " + req.category().label + " " + req.amount() + " " + currency,
                    req.amount(), currency);
                RecurringGift g = new RecurringGift();
                g.setMemberId(m.getId());
                g.setCategory(req.category());
                g.setAmount(req.amount());
                g.setCurrency(currency);
                g.setEmail(payerEmail);
                g.setPlanCode(planCode);
                recurring.save(g);
                d.setRecurringGiftId(g.getId());
            }
        }
        donations.save(d);

        var init = paystack.initialize(payerEmail, req.amount(), currency, reference, frontendUrl + "/give/thank-you",
            // a monthly plan is charged to a card; one-off gifts are limited to the chosen method
            req.recurring() ? List.of("card") : List.of(req.method().channel), planCode,
            Map.of("category", req.category().name(), "donation_id", d.getId().toString()));
        return new InitiateResponse(init.authorizationUrl(), reference);
    }

    /** Called from the thank-you page. Asks the provider (never the browser) whether the payment succeeded. */
    @Transactional
    public DonationDto verify(String reference) {
        Donation d = donations.findByReferenceForUpdate(reference).orElseThrow(() -> Web.notFound("Gift"));
        if (d.getStatus() == Status.PENDING && paystack.configured()) {
            JsonNode data = paystack.verify(reference);
            if (data != null) applyProviderResult(d, data);
        }
        return toDto(d);
    }

    @Transactional
    public void handleWebhook(String rawBody, String signature) {
        if (!paystack.validSignature(rawBody, signature)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid signature");
        }
        JsonNode event;
        try {
            event = json.readTree(rawBody);
        } catch (Exception e) {
            throw Web.badRequest("Invalid JSON");
        }
        String type = event.path("event").asText();
        JsonNode data = event.path("data");
        switch (type) {
            case "charge.success" -> onChargeSuccess(data);
            case "subscription.create" -> recurring.findByPlanCode(data.path("plan").path("plan_code").asText())
                .ifPresent(g -> {
                    g.setSubscriptionCode(data.path("subscription_code").asText(null));
                    g.setEmailToken(data.path("email_token").asText(null));
                    g.setStatus(RecurringGift.ACTIVE);
                });
            case "subscription.disable", "subscription.not_renew" ->
                recurring.findBySubscriptionCode(data.path("subscription_code").asText())
                    .ifPresent(g -> g.setStatus(RecurringGift.CANCELLED));
            case "refund.processed" -> donations.findByReferenceForUpdate(data.path("transaction_reference").asText())
                .ifPresent(d -> {
                    d.setStatus(Status.REFUNDED);
                    audit.log("REFUNDED", "donation", d.getId(), d.getProviderReference());
                });
            default -> log.debug("Ignoring Paystack event {}", type);
        }
    }

    private void onChargeSuccess(JsonNode webhookData) {
        String reference = webhookData.path("reference").asText();
        // Re-check with the provider rather than relying on the webhook payload alone
        JsonNode data = Optional.ofNullable(paystack.verify(reference)).orElse(webhookData);
        Optional<Donation> existing = donations.findByReferenceForUpdate(reference);
        if (existing.isPresent()) {
            applyProviderResult(existing.get(), data);
            return;
        }
        // A later monthly charge from a subscription: record it as a new gift
        String planCode = data.path("plan").isObject() ? data.path("plan").path("plan_code").asText(null)
            : data.path("plan").asText(null);
        if (planCode == null && data.path("plan_object").isObject()) {
            planCode = data.path("plan_object").path("plan_code").asText(null);
        }
        if (planCode == null) {
            log.warn("charge.success for unknown reference {}", reference);
            return;
        }
        recurring.findByPlanCode(planCode).ifPresent(g -> {
            Donation d = new Donation();
            d.setMemberId(g.getMemberId());
            d.setCategory(g.getCategory());
            d.setAmount(g.getAmount());
            d.setCurrency(g.getCurrency());
            d.setPaymentMethod(Method.CARD);
            d.setProviderReference(reference);
            d.setRecurring(true);
            d.setRecurringGiftId(g.getId());
            d.setDonorEmail(g.getEmail());
            members.findById(g.getMemberId()).ifPresent(m -> d.setDonorName(m.getUser().getFullName()));
            donations.save(d);
            applyProviderResult(d, data);
        });
    }

    /** Marks the gift paid only if the provider says it succeeded for exactly the amount and currency we asked for. */
    private void applyProviderResult(Donation d, JsonNode data) {
        if (d.getStatus() != Status.PENDING) return;
        String status = data.path("status").asText();
        if ("success".equals(status)) {
            boolean amountOk = data.path("amount").asLong(-1) == PaystackClient.toMinor(d.getAmount());
            boolean currencyOk = d.getCurrency().equalsIgnoreCase(data.path("currency").asText());
            if (!amountOk || !currencyOk) {
                log.error("Payment {} does not match: expected {} {}, provider reported {} {}", d.getProviderReference(),
                    PaystackClient.toMinor(d.getAmount()), d.getCurrency(), data.path("amount"), data.path("currency"));
                d.setStatus(Status.FAILED);
                audit.log("AMOUNT_MISMATCH", "donation", d.getId(), d.getProviderReference());
                return;
            }
            d.setStatus(Status.SUCCESSFUL);
            d.setPaidAt(Instant.now());
            Method m = Method.fromChannel(data.path("channel").asText());
            if (m != null) d.setPaymentMethod(m);
            donations.saveAndFlush(d);
            sendReceipt(d);
        } else if ("failed".equals(status) || "reversed".equals(status)) {
            d.setStatus(Status.FAILED);
        }
        // "abandoned" / "ongoing": leave PENDING, the customer may still complete it
    }

    private void sendReceipt(Donation d) {
        String amount = d.getCurrency() + " " + NumberFormat.getNumberInstance(Locale.US).format(d.getAmount());
        byte[] pdf = ReceiptPdf.build(d, d.getDonorName(), time.zone());
        email.send(d.getDonorEmail(), "Thank you for your gift to The Exalted House", """
            Thank you%s.

            We have received your %s of %s (receipt %s). Your receipt is attached%s.

            "God loveth a cheerful giver." 2 Corinthians 9:7

            The Exalted House
            """.formatted(d.getDonorName() == null ? "" : ", " + d.getDonorName().split(" ")[0],
            d.getCategory().label.toLowerCase(), amount, d.getProviderReference(),
            d.getMemberId() == null ? "" : " and is always available in your member portal"),
            "receipt-" + d.getProviderReference() + ".pdf", pdf);
        if (d.getMemberId() != null) {
            members.findById(d.getMemberId()).ifPresent(m -> notifications.notifyUser(m.getUser().getId(),
                "Gift received", "Thank you. We received your " + d.getCategory().label + " of " + amount + "."));
        }
    }

    @Transactional(readOnly = true)
    public List<DonationDto> history(UUID userId) {
        return members.findByUserId(userId)
            .map(m -> donations.findByMemberIdOrderByCreatedAtDesc(m.getId()).stream()
                .filter(d -> d.getStatus() != Status.PENDING || d.getCreatedAt().isAfter(Instant.now().minusSeconds(86400)))
                .map(GivingService::toDto).toList())
            .orElse(List.of());
    }

    @Transactional(readOnly = true)
    public byte[] receipt(UUID userId, UUID donationId) {
        Donation d = donations.findById(donationId).orElseThrow(() -> Web.notFound("Gift"));
        UUID memberId = members.findByUserId(userId).map(Member::getId).orElse(null);
        // Members only ever see their own gifts
        if (memberId == null || !memberId.equals(d.getMemberId())) throw Web.notFound("Gift");
        if (d.getStatus() != Status.SUCCESSFUL && d.getStatus() != Status.REFUNDED) {
            throw Web.badRequest("A receipt is available once the payment is confirmed");
        }
        return ReceiptPdf.build(d, d.getDonorName(), time.zone());
    }

    @Transactional(readOnly = true)
    public List<RecurringDto> recurringGifts(UUID userId) {
        return members.findByUserId(userId)
            .map(m -> recurring.findByMemberIdOrderByCreatedAtDesc(m.getId()).stream()
                .filter(g -> !RecurringGift.PENDING.equals(g.getStatus()))
                .map(g -> new RecurringDto(g.getId(), g.getCategory(), g.getCategory().label, g.getAmount(),
                    g.getCurrency(), g.getStatus(), g.getCreatedAt())).toList())
            .orElse(List.of());
    }

    @Transactional
    public void cancelRecurring(UUID userId, UUID giftId) {
        RecurringGift g = recurring.findById(giftId).orElseThrow(() -> Web.notFound("Monthly gift"));
        UUID memberId = members.findByUserId(userId).map(Member::getId).orElse(null);
        if (!g.getMemberId().equals(memberId)) throw Web.notFound("Monthly gift");
        if (RecurringGift.CANCELLED.equals(g.getStatus())) return;
        if (g.getSubscriptionCode() != null && g.getEmailToken() != null) {
            paystack.disableSubscription(g.getSubscriptionCode(), g.getEmailToken());
        }
        g.setStatus(RecurringGift.CANCELLED);
        audit.log("CANCEL", "recurring_gift", giftId, g.getCategory() + " " + g.getAmount());
    }

    static DonationDto toDto(Donation d) {
        return new DonationDto(d.getId(), d.getCategory(), d.getCategory().label, d.getAmount(), d.getCurrency(),
            d.getPaymentMethod(), d.getProviderReference(), d.getStatus(), d.isRecurring(), d.getPaidAt(),
            d.getCreatedAt());
    }
}
