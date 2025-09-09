package com.daivin.auth.controller;

import com.daivin.auth.jwt.JwtTokenProvider;
import com.daivin.auth.token.RefreshTokenService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final JwtTokenProvider jwtTokenProvider;
    private final RefreshTokenService refreshTokenService;

    public AuthController(JwtTokenProvider jwtTokenProvider, RefreshTokenService refreshTokenService) {
        this.jwtTokenProvider = jwtTokenProvider;
        this.refreshTokenService = refreshTokenService;
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(HttpServletRequest request) {
        String refresh = null;
        if (request.getCookies() != null) {
            for (Cookie c : request.getCookies()) {
                if ("refresh_token".equals(c.getName())) {
                    refresh = c.getValue();
                    break;
                }
            }
        }
        if (refresh == null) {
            return ResponseEntity.status(401).build();
        }
        String userId = refreshTokenService.userIdFrom(refresh);
        if (userId == null || !refreshTokenService.validate(userId, refresh)) {
            return ResponseEntity.status(401).build();
        }
        String access = jwtTokenProvider.createAccessToken(userId);
        return ResponseEntity.ok().header("Authorization", "Bearer " + access).body(new java.util.HashMap<>() {{ put("access", access); }});
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletRequest request) {
        String refresh = null;
        if (request.getCookies() != null) {
            for (Cookie c : request.getCookies()) {
                if ("refresh_token".equals(c.getName())) {
                    refresh = c.getValue();
                    break;
                }
            }
        }
        if (refresh != null) {
            refreshTokenService.revokeByToken(refresh);
        }
        return ResponseEntity.noContent().build();
    }
}


