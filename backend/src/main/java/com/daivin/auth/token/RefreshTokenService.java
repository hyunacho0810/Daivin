package com.daivin.auth.token;

import java.security.SecureRandom;
import java.util.Base64;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class RefreshTokenService {

    private final RefreshTokenRedisRepository repository;
    private final long refreshTtlMs;
    private final SecureRandom random = new SecureRandom();

    public RefreshTokenService(RefreshTokenRedisRepository repository,
                               @Value("${jwt.refresh.ttl-ms:${JWT_REFRESH_TTL_MS:604800000}}") long refreshTtlMs) {
        this.repository = repository;
        this.refreshTtlMs = refreshTtlMs;
    }

    public String issueRefreshToken(String userId) {
        byte[] bytes = new byte[48];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        repository.save(userId, token, refreshTtlMs);
        return token;
    }

    public boolean validate(String userId, String token) {
        String saved = repository.findByUserId(userId);
        return saved != null && saved.equals(token);
    }

    public void revoke(String userId) {
        repository.deleteByUserId(userId);
    }

    public void revokeByToken(String token) {
        repository.deleteByToken(token);
    }

    public String userIdFrom(String token) {
        return repository.findUserIdByToken(token);
    }
}



