package com.exaltedhouse.members;

import com.exaltedhouse.users.User;
import com.exaltedhouse.users.UserRepository;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Finds the member record for a user, creating one for staff accounts that never had one. */
@Component
public class MemberLookup {

    private final MemberRepository members;
    private final UserRepository users;

    public MemberLookup(MemberRepository members, UserRepository users) {
        this.members = members;
        this.users = users;
    }

    @Transactional
    public Member forUser(UUID userId) {
        return members.findByUserId(userId).orElseGet(() -> {
            User user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in"));
            Member m = new Member();
            m.setUser(user);
            return members.save(m);
        });
    }
}
