package com.daivin.auth;

import com.daivin.user.domain.User;
import com.daivin.user.domain.UserRepository;
import java.time.LocalDateTime;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Profile;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Primary
public class CustomOAuth2UserService extends DefaultOAuth2UserService {

    private final UserRepository userRepository;
    private final OAuth2UserService<OAuth2UserRequest, OAuth2User> delegate;

    @Autowired
    public CustomOAuth2UserService(UserRepository userRepository) {
        System.out.println("CustomOAuth2UserService constructor called!");
        this.userRepository = userRepository;
        this.delegate = new DefaultOAuth2UserService();
    }

    public CustomOAuth2UserService(UserRepository userRepository,
                                   OAuth2UserService<OAuth2UserRequest, OAuth2User> delegate) {
        this.userRepository = userRepository;
        this.delegate = delegate;
    }

    @Override
    @Transactional
    public OAuth2User loadUser(OAuth2UserRequest userRequest) throws OAuth2AuthenticationException {
        System.out.println("CustomOAuth2UserService.loadUser() called");
        
        OAuth2User oAuth2User = delegate.loadUser(userRequest);
        String registrationId = userRequest.getClientRegistration().getRegistrationId();

        if (!"google".equalsIgnoreCase(registrationId)) {
            throw new OAuth2AuthenticationException("Only Google login is supported");
        }

        Map<String, Object> attributes = oAuth2User.getAttributes();
        String sub = (String) attributes.get("sub");
        String email = (String) attributes.get("email");
        String name = (String) attributes.getOrDefault("name", "");
        String picture = (String) attributes.getOrDefault("picture", "");

        System.out.println("OAuth2User attributes - sub: " + sub + ", email: " + email + ", name: " + name);

        User user = userRepository.findByProviderAndProviderId("GOOGLE", sub)
                .orElseGet(User::new);

        if (user.getId() == null) {
            System.out.println("Creating new user for email: " + email);
            user.setProvider("GOOGLE");
            user.setProviderId(sub);
            user.setEmail(email);
            user.setName(name);
            user.setPictureUrl(picture);
            user.setCreatedAt(LocalDateTime.now());
        } else {
            System.out.println("Updating existing user for email: " + email);
            user.setEmail(email);
            user.setName(name);
            user.setPictureUrl(picture);
        }
        user.setUpdatedAt(LocalDateTime.now());
        
        User savedUser = userRepository.save(user);
        System.out.println("User saved with ID: " + savedUser.getId() + ", email: " + savedUser.getEmail());

        // 이메일을 name으로 사용하여 JWT subject가 이메일이 되도록 함
        return new org.springframework.security.oauth2.core.user.DefaultOAuth2User(
            oAuth2User.getAuthorities(),
            oAuth2User.getAttributes(),
            "email" // name attribute key를 email로 설정
        );
    }
}


