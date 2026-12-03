package com.exaltedhouse.config;

import com.exaltedhouse.members.Member;
import com.exaltedhouse.members.MemberRepository;
import com.exaltedhouse.users.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Creates the first Admin from ADMIN_EMAIL / ADMIN_PASSWORD, so someone can log in and assign other roles. */
@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository users;
    private final RoleRepository roles;
    private final MemberRepository members;
    private final PasswordEncoder encoder;
    private final String email;
    private final String password;

    public AdminBootstrap(UserRepository users, RoleRepository roles, MemberRepository members, PasswordEncoder encoder,
                          @Value("${app.admin.email}") String email, @Value("${app.admin.password}") String password) {
        this.users = users;
        this.roles = roles;
        this.members = members;
        this.encoder = encoder;
        this.email = email;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (email == null || email.isBlank()) return;
        Role admin = roles.findByName(UserRole.ADMIN).orElseThrow();
        Role member = roles.findByName(UserRole.MEMBER).orElseThrow();
        User user = users.findByEmailIgnoreCase(email.trim()).orElse(null);
        if (user == null) {
            if (password == null || password.length() < 8) {
                log.warn("ADMIN_EMAIL is set but ADMIN_PASSWORD is missing or shorter than 8 characters; no admin created");
                return;
            }
            user = new User();
            user.setEmail(email.trim().toLowerCase());
            user.setPasswordHash(encoder.encode(password));
            user.setFirstName("Church");
            user.setLastName("Admin");
            user.getRoles().add(member);
            user.getRoles().add(admin);
            users.save(user);
            Member m = new Member();
            m.setUser(user);
            members.save(m);
            log.info("Created admin account {}", user.getEmail());
        } else if (user.getRoles().stream().noneMatch(r -> r.getName() == UserRole.ADMIN)) {
            user.getRoles().add(admin);
            log.info("Granted ADMIN role to {}", user.getEmail());
        }
    }
}
