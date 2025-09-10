package com.daivin.auth;

import com.daivin.user.domain.User;
import com.daivin.user.domain.UserRepository;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class CustomOidcUserService implements org.springframework.security.oauth2.client.userinfo.OAuth2UserService<OidcUserRequest, OidcUser> {
    
    private final OidcUserService delegate;
    private final UserRepository userRepository;

    @Autowired
    public CustomOidcUserService(UserRepository userRepository) {
        System.out.println("CustomOidcUserService constructor called!");
        this.userRepository = userRepository;
        this.delegate = new OidcUserService();
    }

    // 테스트를 위한 주입 가능 생성자
    public CustomOidcUserService(UserRepository userRepository, OidcUserService delegate) {
        this.userRepository = userRepository;
        this.delegate = delegate;
    }

    @Override
    @Transactional
    public OidcUser loadUser(OidcUserRequest req) throws OAuth2AuthenticationException {
        System.out.println("CustomOidcUserService.loadUser() called");
        
        OidcUser oidcUser = delegate.loadUser(req); // 구글 userinfo/id token 파싱
        String sub = oidcUser.getSubject();                 // OIDC 표준 subject
        String email = oidcUser.getEmail();                   // scope에 email 있어야 함
        String name = (String) oidcUser.getAttributes().getOrDefault("name", "");
        String picture = (String) oidcUser.getAttributes().getOrDefault("picture", "");

        System.out.println("OIDC User attributes - sub: " + sub + ", email: " + email + ", name: " + name);

        // upsert
        User user = userRepository.findByProviderAndProviderId("GOOGLE", sub)
                .orElseGet(User::new);
        if (user.getId() == null) {
            System.out.println("Creating new user for email: " + email);
            user.setProvider("GOOGLE");
            user.setProviderId(sub);
            user.setCreatedAt(LocalDateTime.now());
        } else {
            System.out.println("Updating existing user for email: " + email);
        }
        user.setEmail(email);
        user.setName(name);
        user.setPictureUrl(picture);
        user.setUpdatedAt(LocalDateTime.now());
        User savedUser = userRepository.save(user);
        System.out.println("User saved with ID: " + savedUser.getId() + ", email: " + savedUser.getEmail());

        // JWT subject를 email로 쓰고 싶다면 name attribute key를 "email"로 통일
        return new DefaultOidcUser(oidcUser.getAuthorities(), oidcUser.getIdToken(),
                oidcUser.getUserInfo(), "email");
    }
}
