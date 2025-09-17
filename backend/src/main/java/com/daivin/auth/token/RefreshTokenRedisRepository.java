package com.daivin.auth.token;

import java.time.Duration;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class RefreshTokenRedisRepository {

    private final StringRedisTemplate redisTemplate;

    public RefreshTokenRedisRepository(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public void save(String userId, String refreshToken, long ttlMs) {
        // userId -> token
        redisTemplate.opsForValue().set(keyUser(userId), refreshToken, Duration.ofMillis(ttlMs));
        // token -> userId
        redisTemplate.opsForValue().set(keyToken(refreshToken), userId, Duration.ofMillis(ttlMs));
    }

    public String findByUserId(String userId) {
        return redisTemplate.opsForValue().get(keyUser(userId));
    }

    public String findUserIdByToken(String token) {
        return redisTemplate.opsForValue().get(keyToken(token));
    }

    public void deleteByUserId(String userId) {
        String token = findByUserId(userId);
        redisTemplate.delete(keyUser(userId));
        if (token != null) {
            redisTemplate.delete(keyToken(token));
        }
    }

    public void deleteByToken(String token) {
        String userId = findUserIdByToken(token);
        redisTemplate.delete(keyToken(token));
        if (userId != null) {
            redisTemplate.delete(keyUser(userId));
        }
    }

    private String keyUser(String userId) {
        return "refresh:uid:" + userId;
    }

    private String keyToken(String token) {
        return "refresh:tok:" + token;
    }
}



