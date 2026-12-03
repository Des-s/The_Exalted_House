package com.exaltedhouse.users;

import com.exaltedhouse.auth.AuthDtos.ChangePasswordRequest;
import com.exaltedhouse.auth.AuthDtos.UserSummary;
import com.exaltedhouse.auth.AuthService;
import com.exaltedhouse.common.Web;
import com.exaltedhouse.members.Member;
import com.exaltedhouse.members.MemberLookup;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/me")
public class MeController {

    public record Profile(String email, String firstName, String lastName, String phone, String profileImage,
                          LocalDate dateOfBirth, String gender, String address, LocalDate joinedAt,
                          String emergencyContactName, String emergencyContactPhone) {}

    public record ProfileUpdate(
        @NotBlank @Size(max = 80) String firstName,
        @NotBlank @Size(max = 80) String lastName,
        @Size(max = 30) String phone,
        @Size(max = 500) String profileImage,
        @Past LocalDate dateOfBirth,
        @Size(max = 30) String gender,
        @Size(max = 300) String address,
        @Size(max = 120) String emergencyContactName,
        @Size(max = 30) String emergencyContactPhone) {}

    private final UserRepository users;
    private final MemberLookup members;
    private final AuthService authService;

    public MeController(UserRepository users, MemberLookup members, AuthService authService) {
        this.users = users;
        this.members = members;
        this.authService = authService;
    }

    @GetMapping
    public UserSummary me(Authentication auth) {
        return AuthService.toSummary(load(Web.userId(auth)));
    }

    @GetMapping("/profile")
    @Transactional
    public Profile profile(Authentication auth) {
        UUID id = Web.userId(auth);
        return toProfile(load(id), members.forUser(id));
    }

    @PutMapping("/profile")
    @Transactional
    public Profile update(@Valid @RequestBody ProfileUpdate req, Authentication auth) {
        UUID id = Web.userId(auth);
        User u = load(id);
        u.setFirstName(req.firstName().trim());
        u.setLastName(req.lastName().trim());
        u.setPhone(Web.blankToNull(req.phone()));
        u.setProfileImage(Web.blankToNull(req.profileImage()));
        Member m = members.forUser(id);
        m.setDateOfBirth(req.dateOfBirth());
        m.setGender(Web.blankToNull(req.gender()));
        m.setAddress(Web.blankToNull(req.address()));
        m.setEmergencyContactName(Web.blankToNull(req.emergencyContactName()));
        m.setEmergencyContactPhone(Web.blankToNull(req.emergencyContactPhone()));
        return toProfile(u, m);
    }

    @PutMapping("/password")
    public ResponseEntity<Void> changePassword(@Valid @RequestBody ChangePasswordRequest req, Authentication auth) {
        authService.changePassword(Web.userId(auth), req.currentPassword(), req.newPassword());
        return ResponseEntity.noContent().build();
    }

    private User load(UUID id) {
        return users.findById(id).filter(User::isActive)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    private static Profile toProfile(User u, Member m) {
        return new Profile(u.getEmail(), u.getFirstName(), u.getLastName(), u.getPhone(), u.getProfileImage(),
            m.getDateOfBirth(), m.getGender(), m.getAddress(), m.getJoinedAt(),
            m.getEmergencyContactName(), m.getEmergencyContactPhone());
    }
}
