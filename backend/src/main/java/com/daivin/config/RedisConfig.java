// src/main/java/com/daivin/config/RedisConfig.java
package com.daivin.config;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.data.redis.RedisProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisPassword;
import org.springframework.data.redis.connection.RedisStandaloneConfiguration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.context.annotation.Primary;
import org.springframework.util.StringUtils;

@Configuration
public class RedisConfig {

    // 1) 기본 커넥션 팩토리 (yml의 spring.data.redis.database = 2 반영)
    @Bean
    @Primary
    public LettuceConnectionFactory defaultConnectionFactory(RedisProperties props) {
        RedisStandaloneConfiguration cfg =
                new RedisStandaloneConfiguration(props.getHost(), props.getPort());
        if (StringUtils.hasText(props.getUsername())) cfg.setUsername(props.getUsername());
        if (StringUtils.hasText(props.getPassword())) cfg.setPassword(RedisPassword.of(props.getPassword()));
        cfg.setDatabase(props.getDatabase()); // 보통 application.yml의 2
        return new LettuceConnectionFactory(cfg);
    }

    // 2) 큐 전용 커넥션 팩토리 (DB=1 고정)
    @Bean(name = "queueConnectionFactory")
    public LettuceConnectionFactory queueConnectionFactory(RedisProperties props) {
        RedisStandaloneConfiguration cfg =
                new RedisStandaloneConfiguration(props.getHost(), props.getPort());
        if (StringUtils.hasText(props.getUsername())) cfg.setUsername(props.getUsername());
        if (StringUtils.hasText(props.getPassword())) cfg.setPassword(RedisPassword.of(props.getPassword()));
        cfg.setDatabase(1);
        return new LettuceConnectionFactory(cfg);
    }

    // 3) 기본 템플릿 (토큰/일반용) — @Primary
    @Bean
    @Primary
    public StringRedisTemplate stringRedisTemplate(
            @Qualifier("defaultConnectionFactory") RedisConnectionFactory cf) {
        return new StringRedisTemplate(cf);
    }

    // 4) 큐 전용 템플릿
    @Bean(name = "queueRedisTemplate")
    public StringRedisTemplate queueRedisTemplate(
            @Qualifier("queueConnectionFactory") RedisConnectionFactory cf) {
        return new StringRedisTemplate(cf);
    }
}
