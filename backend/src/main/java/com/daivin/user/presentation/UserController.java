package com.daivin.user.presentation;

import com.daivin.user.application.UserService;
import com.daivin.user.domain.User;
import com.daivin.user.presentation.dto.UserMeResponse;
import java.security.Principal;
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
    public UserMeResponse me(Principal principal) {
        if (principal == null) {
            return new UserMeResponse(false, null, null, null, null);
        }

        String email = principal.getName();
        Optional<User> user = userService.findUserByEmail(email);

        if (user.isPresent()) {
            User u = user.get();
            return new UserMeResponse(
                true,
                u.getId(),
                u.getEmail(),
                u.getName(),
                u.getPictureUrl() != null ? u.getPictureUrl() : ""
            );
        } else {
            return new UserMeResponse(false, null, null, null, null);
        }
    }
}



