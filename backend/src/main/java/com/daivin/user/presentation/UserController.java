package com.daivin.user.presentation;

import com.daivin.user.application.UserService;
import com.daivin.user.domain.User;
import com.daivin.security.UserPrincipal;
import com.daivin.user.presentation.dto.UserMeResponse;
import java.util.Optional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

@RestController
@RequestMapping("/api")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public UserMeResponse me(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return new UserMeResponse(false, null, null, null, null);
        }

        Long userId = principal.getUserId();
        Optional<User> user = userService.findById(userId);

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



