package com.daivin.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.daivin.user.domain.User;
import com.daivin.user.domain.UserRepository;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

@ExtendWith(MockitoExtension.class)
class CustomOidcUserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private OidcUserService delegate;

    private CustomOidcUserService service;

    @BeforeEach
    void setUp() {
        service = new CustomOidcUserService(userRepository, delegate);
    }

    @Test
    @DisplayName("OIDC 로그인 - 신규 사용자 저장 및 DefaultOidcUser 반환")
    void loadUser_newUser() {
        Map<String, Object> claims = Map.of(
                "sub", "sub-123",
                "email", "test@example.com",
                "name", "Tester",
                "picture", "http://pic"
        );
        OidcIdToken idToken = new OidcIdToken("token", Instant.now(), Instant.now().plusSeconds(60), claims);
        OidcUserInfo userInfo = new OidcUserInfo(claims);
        OidcUser mockUser = new org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser(
                java.util.List.of(), idToken, userInfo, "email");

        when(delegate.loadUser(any(OidcUserRequest.class))).thenReturn(mockUser);
        when(userRepository.findByProviderAndProviderId("GOOGLE", "sub-123")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        // OidcUserRequest는 delegate.loadUser만 쓰이므로, 목이 파라미터를 무시하게 설정했고 임의 객체를 전달
        OidcUser result = service.loadUser(org.mockito.Mockito.mock(OidcUserRequest.class));

        assertThat(result.getEmail()).isEqualTo("test@example.com");
    }
}


