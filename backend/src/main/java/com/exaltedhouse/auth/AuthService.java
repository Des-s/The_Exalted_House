package com.exaltedhouse.auth;

import com.exaltedhouse.auth.AuthDtos.*;
import com.exaltedhouse.members.Member;
import com.exaltedhouse.members.MemberRepository;
import com.exaltedhouse.notifications.EmailService;
import com.exaltedhouse.users.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository users;
    private final RoleRepository roles;
    private final MemberRepository members;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final long refreshDays;
    private final PasswordResetTokenRepository resetTokens;
    private final EmailService email;
    private final String frontendUrl;

    public AuthService(UserRepository users, RoleRepository roles, MemberRepository members,
                       RefreshTokenRepository refreshTokens, PasswordEncoder encoder, JwtService jwt,
                       @Value("${app.jwt.refresh-token-days}") long refreshDays,
                       PasswordResetTokenRepository resetTokens, EmailService email,
                       @Value("${app.frontend-url}") String frontendUrl) {
        this.resetTokens = resetTokens;
        this.email = email;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
        this.users = users;
        this.roles = roles;
        this.members = members;
        this.refreshTokens = refreshTokens;
        this.encoder = encoder;
        this.jwt = jwt;
        this.refreshDays = refreshDays;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(encoder.encode(req.password()));
        user.setFirstName(req.firstName().trim());
        user.setLastName(req.lastName().trim());
        user.setPhone(req.phone() == null || req.phone().isBlank() ? null : req.phone().trim());
        user.getRoles().add(roles.findByName(UserRole.MEMBER)
            .orElseThrow(() -> new IllegalStateException("MEMBER role is missing from the roles table")));
        users.save(user);

        Member member = new Member();
        member.setUser(user);
        members.save(member);

        return issueTokens(user);
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        User user = users.findByEmailIgnoreCase(req.email().trim())
            .orElseThrow(AuthService::badCredentials);
        if (!user.isActive() || !encoder.matches(req.password(), user.getPasswordHash())) {
            throw badCredentials();
        }
        user.setLastLoginAt(Instant.now());
        return issueTokens(user);
    }

    // noRollbackFor: the "revoke everything" step below must survive the exception we throw after it
    @Transactional(noRollbackFor = ResponseStatusException.class)
    public AuthResponse refresh(String rawToken) {
        RefreshToken stored = refreshTokens.findByTokenHash(hash(rawToken))
            .orElseThrow(AuthService::invalidRefresh);
        if (stored.isRevoked()) {
            // A used token came back: treat it as stolen and end all of this user's sessions
            refreshTokens.revokeAllForUser(stored.getUserId());
            throw invalidRefresh();
        }
        if (stored.getExpiresAt().isBefore(Instant.now())) {
            throw invalidRefresh();
        }
        User user = users.findById(stored.getUserId())
            .filter(User::isActive)
            .orElseThrow(AuthService::invalidRefresh);
        stored.setRevoked(true); // rotation: each refresh token works once
        return issueTokens(user);
    }

    @Transactional
    public void logout(String rawToken) {
        refreshTokens.findByTokenHash(hash(rawToken)).ifPresent(t -> t.setRevoked(true));
    }

    @Transactional
    public void requestPasswordReset(String rawEmail) {
        users.findByEmailIgnoreCase(rawEmail.trim()).filter(User::isActive).ifPresent(user -> {
            resetTokens.invalidateAllForUser(user.getId());
            String raw = generateRawToken();
            PasswordResetToken t = new PasswordResetToken();
            t.setUserId(user.getId());
            t.setTokenHash(hash(raw));
            t.setExpiresAt(Instant.now().plus(1, ChronoUnit.HOURS));
            resetTokens.save(t);
            email.send(user.getEmail(), "Reset your Exalted House password", """
                Hello %s,

                We received a request to reset your password. Open this link within one hour to choose a new one:

                %s/reset-password?token=%s

                If you did not ask for this, you can ignore this email; your password will not change.

                The Exalted House
                """.formatted(user.getFirstName(), frontendUrl, raw));
        });
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        PasswordResetToken t = resetTokens.findByTokenHash(hash(rawToken))
            .filter(x -> !x.isUsed() && x.getExpiresAt().isAfter(Instant.now()))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "This reset link is invalid or has expired. Please request a new one."));
        User user = users.findById(t.getUserId()).orElseThrow(AuthService::invalidRefresh);
        user.setPasswordHash(encoder.encode(newPassword));
        t.setUsed(true);
        refreshTokens.revokeAllForUser(user.getId()); // sign out everywhere
    }

    @Transactional
    public void changePassword(java.util.UUID userId, String current, String next) {
        User user = users.findById(userId).orElseThrow(AuthService::invalidRefresh);
        if (!encoder.matches(current, user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Your current password is not correct");
        }
        user.setPasswordHash(encoder.encode(next));
    }

    public static UserSummary toSummary(User u) {
        return new UserSummary(u.getId(), u.getEmail(), u.getFirstName(), u.getLastName(), u.getPhone(),
            u.getProfileImage(), u.getRoles().stream().map(r -> r.getName().name()).sorted().toList());
    }

    private AuthResponse issueTokens(User user) {
        String rawRefresh = generateRawToken();
        RefreshToken rt = new RefreshToken();
        rt.setUserId(user.getId());
        rt.setTokenHash(hash(rawRefresh));
        rt.setExpiresAt(Instant.now().plus(refreshDays, ChronoUnit.DAYS));
        refreshTokens.save(rt);
        return new AuthResponse(jwt.generateAccessToken(user), rawRefresh, toSummary(user));
    }

    private static String generateRawToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String hash(String raw) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static ResponseStatusException badCredentials() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
    }

    private static ResponseStatusException invalidRefresh() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired refresh token");
    }
}