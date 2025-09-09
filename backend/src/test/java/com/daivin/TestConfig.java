package com.daivin;

import com.daivin.auth.token.RefreshTokenRedisRepository;
import com.daivin.user.domain.UserRepository;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.mockito.Mockito;

@TestConfiguration
public class TestConfig {

    @Bean
    @Primary
    public StringRedisTemplate stringRedisTemplate() {
        return Mockito.mock(StringRedisTemplate.class);
    }

    @Bean
    @Primary
    public RefreshTokenRedisRepository refreshTokenRedisRepository(StringRedisTemplate stringRedisTemplate) {
        return new RefreshTokenRedisRepository(stringRedisTemplate);
    }

    @Bean
    @Primary
    public UserRepository userRepository() {
        return Mockito.mock(UserRepository.class);
    }
}
