package com.daivin.auth.oauth;

import com.daivin.auth.jwt.JwtTokenProvider;
import com.daivin.auth.token.RefreshTokenService;
import com.daivin.user.domain.User;
import com.daivin.user.domain.UserRepository;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

@Component
public class OAuth2SuccessHandler implements AuthenticationSuccessHandler {

    private final JwtTokenProvider jwtTokenProvider;
    private final RefreshTokenService refreshTokenService;
    private final UserRepository userRepository;
    private final String cookieDomain;
    private final boolean cookieSecure;
    private final String cookieSameSite;
    private final long refreshTtlMs;
    private final String frontBaseUrl;

    public OAuth2SuccessHandler(
            JwtTokenProvider jwtTokenProvider,
            RefreshTokenService refreshTokenService,
            UserRepository userRepository,
            @Value("${cookie.domain:}") String cookieDomain,
            @Value("${cookie.secure:false}") boolean cookieSecure,
            @Value("${cookie.same-site:Lax}") String cookieSameSite,
            @Value("${jwt.refresh.ttl-ms:604800000}") long refreshTtlMs,
            @Value("${front.base-url:http://localhost:5173}") String frontBaseUrl
    ) {
        this.jwtTokenProvider = jwtTokenProvider;
        this.refreshTokenService = refreshTokenService;
        this.userRepository = userRepository;
        this.cookieDomain = cookieDomain;
        this.cookieSecure = cookieSecure;
        this.cookieSameSite = cookieSameSite;
        this.refreshTtlMs = refreshTtlMs;
        this.frontBaseUrl = frontBaseUrl;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication)
            throws IOException, ServletException {
        org.springframework.security.oauth2.core.user.OAuth2User oauth2User =
            (org.springframework.security.oauth2.core.user.OAuth2User) authentication.getPrincipal();

        String provider = "GOOGLE";
        String sub = oauth2User.getAttribute("sub");

        User user = userRepository.findByProviderAndProviderId(provider, sub)
                .orElseThrow(() -> new IllegalStateException("User not found after OAuth2 login"));

        String access = jwtTokenProvider.createAccessToken(user.getId(), user.getRole());
        String refresh = refreshTokenService.issueRefreshToken(String.valueOf(user.getId()));
        // Set refresh token cookie for browser
        var cookie = ResponseCookie.from("refresh_token", refresh)
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/")
                .maxAge(refreshTtlMs / 1000);
        if (!cookieDomain.isEmpty()) {
            cookie.domain(cookieDomain);
        }
        cookie.sameSite(cookieSameSite);
        response.addHeader("Set-Cookie", cookie.build().toString());

        // Redirect to front with access token (fragment to avoid logs)
        String redirect = frontBaseUrl + "/auth/callback#access=" + access;
        response.sendRedirect(redirect);
    }
}



