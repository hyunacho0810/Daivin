package com.daivin.user.application;

import com.daivin.shared.error.NotFoundException;
import com.daivin.user.domain.User;
import com.daivin.user.domain.UserRepository;
import java.util.Map;
import java.util.Optional;

import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public Optional<User> findUserByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    public Optional<User> findById(Long id) {
        return userRepository.findById(id);
    }

    public Map<String, Object> buildCurrentUserInfo(org.springframework.security.oauth2.core.user.OAuth2User user) {
        if (user == null) {
            return Map.of("authenticated", false);
        }
        return Map.of(
                "authenticated", true,
                "name", user.getAttribute("name"),
                "email", user.getAttribute("email"),
                "picture", user.getAttribute("picture")
        );
    }

    /** 이름 변경 유스케이스 */
    @Transactional
    public User changeName(Long userId, String newName) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found: " + userId));
        user.changeName(newName);   // 도메인 규칙 적용(검증 포함)
        return userRepository.save(user); // JPA에선 변경감지로도 되지만 포트 일관성 위해 save 호출
    }
}



