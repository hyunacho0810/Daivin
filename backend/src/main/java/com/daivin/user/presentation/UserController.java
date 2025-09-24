package com.daivin.user.presentation;

import com.daivin.user.application.UserService;
import com.daivin.user.domain.User;
import com.daivin.security.UserPrincipal;
import com.daivin.user.presentation.dto.UpdateNameRequest;
import com.daivin.user.presentation.dto.UserMeResponse;
import java.util.Optional;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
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

    /** 이름 변경: 본인만 가능 */
    @PatchMapping("/me/name")
    public UserMeResponse updateMyName(@AuthenticationPrincipal UserPrincipal principal,
                                       @Valid @RequestBody UpdateNameRequest request) {
        if (principal == null) {
            // 스프링 시큐리티에서 보통 401로 빠지도록 설정하지만 안전하게 처리
            throw new org.springframework.security.access.AccessDeniedException("Unauthorized");
        }
        User updated = userService.changeName(principal.getUserId(), request.name());
        return new UserMeResponse(
                true,
                updated.getId(),
                updated.getEmail(),
                updated.getName(),
                updated.getPictureUrl() != null ? updated.getPictureUrl() : ""
        );
    }
}



