package com.daivin.user.infrastructure.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.daivin.user.domain.User;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class UserRepositoryAdapterTest {

    @Mock
    private UserJpaRepository jpaRepository;

    @InjectMocks
    private UserRepositoryAdapter adapter;

    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setEmail("test@example.com");
    }

    @Test
    @DisplayName("findByEmail은 JPA 리포지토리에 위임한다")
    void findByEmail_delegates() {
        when(jpaRepository.findByEmail("test@example.com")).thenReturn(Optional.of(user));
        assertThat(adapter.findByEmail("test@example.com")).contains(user);
    }

    @Test
    @DisplayName("save는 JPA 리포지토리에 위임한다")
    void save_delegates() {
        when(jpaRepository.save(any(User.class))).thenReturn(user);
        assertThat(adapter.save(user)).isEqualTo(user);
    }
}


