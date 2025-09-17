package com.daivin.auth.jwt;

import com.daivin.security.UserPrincipal;
import com.daivin.user.domain.Role;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.security.Key;
import java.time.Instant;
import java.util.Date;
import java.util.Map;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;
import jakarta.servlet.http.HttpServletRequest;

@Component
public class JwtTokenProvider {

    private final Key accessKey;
    private final long accessTtlMs;

    public JwtTokenProvider(
            @Value("${jwt.access.secret-base64:${JWT_ACCESS_SECRET_BASE64:}}") String accessSecretBase64,
            @Value("${jwt.access.ttl-ms:${JWT_ACCESS_TTL_MS:3600000}}") long accessTtlMs
    ) {
        if (accessSecretBase64 == null || accessSecretBase64.isBlank()) {
            this.accessKey = Keys.secretKeyFor(SignatureAlgorithm.HS256);
        } else {
            this.accessKey = Keys.hmacShaKeyFor(Decoders.BASE64.decode(accessSecretBase64));
        }
        this.accessTtlMs = accessTtlMs;
    }

    public String createAccessToken(Long userId, Role role) {
        Instant now = Instant.now();
        return Jwts.builder()
                .setSubject(String.valueOf(userId))
                .addClaims(Map.of(
                        "role", role.name()
                ))
                .setIssuedAt(Date.from(now))
                .setExpiration(Date.from(now.plusMillis(accessTtlMs)))
                .signWith(accessKey, SignatureAlgorithm.HS256)
                .compact();
    }

    public boolean validateAccessToken(String token) {
        try {
            Jwts.parserBuilder().setSigningKey(accessKey).build().parseClaimsJws(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public Authentication getAuthentication(String token) {
        Claims claims = Jwts.parserBuilder().setSigningKey(accessKey).build().parseClaimsJws(token).getBody();
        String subject = claims.getSubject();
        String roleName = Optional.ofNullable(claims.get("role", String.class)).orElse(Role.USER.name());
        Role role = Role.valueOf(roleName);
        Long userId = Long.valueOf(subject);

        UserPrincipal principal = new UserPrincipal(userId, role);
        return new UsernamePasswordAuthenticationToken(
                principal,
                token,
                java.util.List.of(new SimpleGrantedAuthority("ROLE_" + role.name()))
        );
    }

    public String resolveAccessToken(HttpServletRequest request) {
        String header = Optional.ofNullable(request.getHeader("Authorization")).orElse("");
        if (header.startsWith("Bearer ")) {
            return header.substring(7);
        }
        return null;
    }

    public String getSubject(String token) {
        try {
            Claims claims = Jwts.parserBuilder().setSigningKey(accessKey).build().parseClaimsJws(token).getBody();
            return claims.getSubject();
        } catch (Exception e) {
            return null;
        }
    }
}



