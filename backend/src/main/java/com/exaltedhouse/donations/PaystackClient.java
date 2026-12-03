package com.exaltedhouse.donations;

import com.fasterxml.jackson.databind.JsonNode;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

/** Thin client for the Paystack API (mobile money, card and bank transfer in Ghana). */
@Component
public class PaystackClient {

    private final String secretKey;
    private final RestClient http;

    public PaystackClient(@Value("${app.paystack.secret-key}") String secretKey,
                          @Value("${app.paystack.base-url}") String baseUrl) {
        this.secretKey = secretKey == null ? "" : secretKey.trim();
        this.http = RestClient.builder().baseUrl(baseUrl)
            .defaultHeader("Authorization", "Bearer " + this.secretKey).build();
    }

    public boolean configured() {
        return !secretKey.isBlank();
    }

    /** Paystack amounts are in the smallest unit (pesewas). */
    public static long toMinor(BigDecimal amount) {
        return amount.setScale(2, RoundingMode.HALF_UP).movePointRight(2).longValueExact();
    }

    public record InitResult(String authorizationUrl, String reference) {}

    public InitResult initialize(String email, BigDecimal amount, String currency, String reference,
                                 String callbackUrl, List<String> channels, String planCode,
                                 Map<String, Object> metadata) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("email", email);
        body.put("amount", toMinor(amount));
        body.put("currency", currency);
        body.put("reference", reference);
        body.put("callback_url", callbackUrl);
        if (channels != null) body.put("channels", channels);
        if (planCode != null) body.put("plan", planCode);
        body.put("metadata", metadata);
        JsonNode data = post("/transaction/initialize", body);
        return new InitResult(data.path("authorization_url").asText(), data.path("reference").asText(reference));
    }

    public String createMonthlyPlan(String name, BigDecimal amount, String currency) {
        JsonNode data = post("/plan", Map.of("name", name, "interval", "monthly",
            "amount", toMinor(amount), "currency", currency));
        return data.path("plan_code").asText();
    }

    public void disableSubscription(String code, String emailToken) {
        post("/subscription/disable", Map.of("code", code, "token", emailToken));
    }

    /** Asks Paystack directly what happened to a transaction. The only source we trust. */
    public JsonNode verify(String reference) {
        try {
            JsonNode res = http.get().uri("/transaction/verify/{ref}", reference).retrieve().body(JsonNode.class);
            return res == null ? null : res.path("data");
        } catch (RestClientException e) {
            return null;
        }
    }

    /** Paystack signs each webhook body with HMAC-SHA512 using the secret key. */
    public boolean validSignature(String rawBody, String signature) {
        if (!configured() || signature == null || rawBody == null) return false;
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
            String expected = HexFormat.of().formatHex(mac.doFinal(rawBody.getBytes(StandardCharsets.UTF_8)));
            return MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),
                signature.trim().toLowerCase().getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            return false;
        }
    }

    private JsonNode post(String path, Object body) {
        if (!configured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Online giving is not set up yet");
        }
        try {
            JsonNode res = http.post().uri(path).contentType(MediaType.APPLICATION_JSON).body(body)
                .retrieve().body(JsonNode.class);
            if (res == null || !res.path("status").asBoolean(false)) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "The payment provider declined the request" +
                        (res != null && res.hasNonNull("message") ? ": " + res.get("message").asText() : ""));
            }
            return res.path("data");
        } catch (RestClientException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not reach the payment provider", e);
        }
    }
}
