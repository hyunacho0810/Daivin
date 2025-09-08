package com.daivin.auth.token;

public class RefreshToken {
    private final String userId;
    private final String token;
    private final long ttlMs;

    public RefreshToken(String userId, String token, long ttlMs) {
        this.userId = userId;
        this.token = token;
        this.ttlMs = ttlMs;
    }

    public String getUserId() { return userId; }
    public String getToken() { return token; }
    public long getTtlMs() { return ttlMs; }
}



