package com.daivin.user.application;

import com.daivin.user.domain.User;
import com.daivin.user.domain.UserRepository;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.core.user.OAuth2User;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private UserService userService;

    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setProvider("GOOGLE");
        user.setProviderId("sub-123");
        user.setEmail("test@example.com");
        user.setName("Tester");
        user.setPictureUrl("http://pic");
    }

    @Test
    @DisplayName("findUserByEmail - 존재하면 반환")
    void findUserByEmail_found() {
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(user));

        Optional<User> result = userService.findUserByEmail("test@example.com");

        assertThat(result).isPresent();
        assertThat(result.get().getEmail()).isEqualTo("test@example.com");
    }

    @Test
    @DisplayName("findUserByEmail - 없으면 empty")
    void findUserByEmail_notFound() {
        when(userRepository.findByEmail("none@example.com")).thenReturn(Optional.empty());

        Optional<User> result = userService.findUserByEmail("none@example.com");

        assertThat(result).isEmpty();
    }

    @Test
    @DisplayName("buildCurrentUserInfo - 사용자 null이면 authenticated=false")
    void buildCurrentUserInfo_nullUser() {
        Map<String, Object> info = userService.buildCurrentUserInfo(null);

        assertThat(info.get("authenticated")).isEqualTo(false);
    }

    @Test
    @DisplayName("buildCurrentUserInfo - 속성 매핑")
    void buildCurrentUserInfo_attributes() {
        OAuth2User oauth2User = new OAuth2User() {
            @Override
            public Map<String, Object> getAttributes() {
                return Map.of(
                        "name", "Tester",
                        "email", "test@example.com",
                        "picture", "http://pic"
                );
            }

            @Override
            public java.util.Collection<? extends org.springframework.security.core.GrantedAuthority> getAuthorities() {
                return java.util.List.of();
            }

            @Override
            public String getName() {
                return "test@example.com";
            }
        };

        Map<String, Object> info = userService.buildCurrentUserInfo(oauth2User);

        assertThat(info.get("authenticated")).isEqualTo(true);
        assertThat(info.get("name")).isEqualTo("Tester");
        assertThat(info.get("email")).isEqualTo("test@example.com");
        assertThat(info.get("picture")).isEqualTo("http://pic");
    }
}


