package com.daivin.user.presentation;

import com.daivin.user.application.UserService;
import com.daivin.user.domain.User;
import java.security.Principal;
import java.util.Map;
import java.util.Optional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public Map<String, Object> me(Principal principal) {
        if (principal == null) {
            return Map.of("authenticated", false);
        }
        
        String email = principal.getName();
        Optional<User> user = userService.findUserByEmail(email);
        
        if (user.isPresent()) {
            User u = user.get();
            return Map.of(
                "authenticated", true,
                "id", u.getId(),
                "email", u.getEmail(),
                "name", u.getName(),
                "picture", u.getPictureUrl() != null ? u.getPictureUrl() : ""
            );
        } else {
            return Map.of("authenticated", false);
        }
    }
}



