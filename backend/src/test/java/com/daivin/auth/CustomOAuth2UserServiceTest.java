package com.daivin.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.daivin.user.domain.User;
import com.daivin.user.domain.UserRepository;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;

@ExtendWith(MockitoExtension.class)
class CustomOAuth2UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private OAuth2UserService<OAuth2UserRequest, OAuth2User> delegate;

    private CustomOAuth2UserService service;

    private ClientRegistration registration;

    @BeforeEach
    void setUp() {
        service = new CustomOAuth2UserService(userRepository, delegate);
        registration = ClientRegistration.withRegistrationId("google")
                .clientId("id")
                .clientSecret("secret")
                .authorizationUri("https://auth")
                .tokenUri("https://token")
                .redirectUri("https://redirect")
                .scope("openid", "email", "profile")
                .authorizationGrantType(org.springframework.security.oauth2.core.AuthorizationGrantType.AUTHORIZATION_CODE)
                .userInfoUri("https://userinfo")
                .userNameAttributeName("email")
                .build();
    }

    @Test
    @DisplayName("구글 로그인 - 신규 사용자 저장 및 DefaultOAuth2User 반환")
    void loadUser_newUser() {
        Map<String, Object> attrs = Map.of(
                "sub", "sub-123",
                "email", "test@example.com",
                "name", "Tester",
                "picture", "http://pic"
        );
        OAuth2User mockUser = new DefaultOAuth2User(List.of(new SimpleGrantedAuthority("ROLE_USER")), attrs, "email");
        when(delegate.loadUser(any())).thenReturn(mockUser);
        when(userRepository.findByProviderAndProviderId("GOOGLE", "sub-123")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setCreatedAt(LocalDateTime.now());
            u.setUpdatedAt(LocalDateTime.now());
            return u;
        });

        OAuth2UserRequest req = new OAuth2UserRequest(registration, new org.springframework.security.oauth2.core.OAuth2AccessToken(
                org.springframework.security.oauth2.core.OAuth2AccessToken.TokenType.BEARER,
                "token", java.time.Instant.now(), java.time.Instant.now().plusSeconds(60)));

        OAuth2User result = service.loadUser(req);
        String email = result.getAttribute("email");
        assertThat(email).isEqualTo("test@example.com");
    }
}


