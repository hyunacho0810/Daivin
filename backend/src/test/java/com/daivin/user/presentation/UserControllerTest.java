package com.daivin.user.presentation;

import com.daivin.user.application.UserService;
import com.daivin.user.domain.User;
import com.daivin.user.presentation.dto.UserMeResponse;
import java.security.Principal;
import java.util.Optional;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserControllerTest {

    @Mock
    private UserService userService;

    @InjectMocks
    private UserController userController;

    @Test
    @DisplayName("/api/me - Principal null이면 authenticated=false")
    void me_noPrincipal() {
        UserMeResponse res = userController.me(null);
        assertThat(res.authenticated()).isFalse();
    }

    @Test
    @DisplayName("/api/me - 사용자 존재하면 응답 필드 매핑")
    void me_ok() {
        Principal principal = () -> "test@example.com";
        User user = new User();
        user.setEmail("test@example.com");
        user.setName("Tester");
        user.setPictureUrl("http://pic");
        when(userService.findUserByEmail("test@example.com")).thenReturn(Optional.of(user));

        UserMeResponse res = userController.me(principal);

        assertThat(res.authenticated()).isTrue();
        assertThat(res.email()).isEqualTo("test@example.com");
        assertThat(res.name()).isEqualTo("Tester");
        assertThat(res.picture()).isEqualTo("http://pic");
    }

    @Test
    @DisplayName("/api/me - 사용자 없으면 authenticated=false")
    void me_notFound() {
        Principal principal = () -> "none@example.com";
        when(userService.findUserByEmail("none@example.com")).thenReturn(Optional.empty());

        UserMeResponse res = userController.me(principal);

        assertThat(res.authenticated()).isFalse();
    }
}


