package com.exaltedhouse.users;

import com.exaltedhouse.audit.AuditService;
import com.exaltedhouse.auth.RefreshTokenRepository;
import com.exaltedhouse.common.PageResponse;
import com.exaltedhouse.common.Specs;
import com.exaltedhouse.common.Web;
import jakarta.persistence.criteria.Join;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserAdminController {

    public record AdminUser(UUID id, String email, String firstName, String lastName, String phone,
                            boolean active, List<String> roles, Instant lastLoginAt, Instant createdAt) {}

    public record RolesUpdate(Set<UserRole> roles) {}

    public record ActiveUpdate(boolean active) {}

    private final UserRepository users;
    private final RoleRepository roles;
    private final RefreshTokenRepository refreshTokens;
    private final AuditService audit;

    public UserAdminController(UserRepository users, RoleRepository roles, RefreshTokenRepository refreshTokens,
                               AuditService audit) {
        this.users = users;
        this.roles = roles;
        this.refreshTokens = refreshTokens;
        this.audit = audit;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public PageResponse<AdminUser> list(@RequestParam(required = false) String q,
                                        @RequestParam(required = false) UserRole role,
                                        @RequestParam(defaultValue = "0") int page,
                                        @RequestParam(required = false) Integer size) {
        Specification<User> byRole = role == null ? null : (root, query, cb) -> {
            query.distinct(true);
            Join<User, Role> r = root.join("roles");
            return cb.equal(r.get("name"), role);
        };
        var result = users.findAll(Specs.all(Specs.search(q, "email", "firstName", "lastName"), byRole),
            PageRequest.of(Math.max(page, 0), Web.clampSize(size, 25, 100), Sort.by("firstName", "lastName")));
        return PageResponse.of(result, UserAdminController::toDto);
    }

    @PutMapping("/{id}/roles")
    @Transactional
    public AdminUser setRoles(@PathVariable UUID id, @RequestBody RolesUpdate req, Authentication auth) {
        User user = users.findById(id).orElseThrow(() -> Web.notFound("User"));
        Set<UserRole> wanted = req.roles() == null ? Set.of() : req.roles();
        if (id.equals(Web.userId(auth)) && !wanted.contains(UserRole.ADMIN)) {
            throw Web.badRequest("You cannot remove your own Admin role");
        }
        user.getRoles().clear();
        wanted.forEach(r -> user.getRoles().add(roles.findByName(r).orElseThrow()));
        if (!wanted.contains(UserRole.MEMBER)) user.getRoles().add(roles.findByName(UserRole.MEMBER).orElseThrow());
        refreshTokens.revokeAllForUser(id); // new roles take effect at next login
        audit.log("SET_ROLES", "user", id, user.getEmail() + " -> " +
            user.getRoles().stream().map(r -> r.getName().name()).sorted().collect(Collectors.joining(",")));
        return toDto(user);
    }

    @PutMapping("/{id}/active")
    @Transactional
    public AdminUser setActive(@PathVariable UUID id, @RequestBody ActiveUpdate req, Authentication auth) {
        if (id.equals(Web.userId(auth)) && !req.active()) throw Web.badRequest("You cannot deactivate yourself");
        User user = users.findById(id).orElseThrow(() -> Web.notFound("User"));
        user.setActive(req.active());
        if (!req.active()) refreshTokens.revokeAllForUser(id);
        audit.log(req.active() ? "ACTIVATE" : "DEACTIVATE", "user", id, user.getEmail());
        return toDto(user);
    }

    static AdminUser toDto(User u) {
        return new AdminUser(u.getId(), u.getEmail(), u.getFirstName(), u.getLastName(), u.getPhone(), u.isActive(),
            u.getRoles().stream().map(r -> r.getName().name()).sorted().toList(), u.getLastLoginAt(), u.getCreatedAt());
    }
}
