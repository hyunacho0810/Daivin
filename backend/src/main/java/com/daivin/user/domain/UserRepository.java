package com.daivin.user.domain;

import java.util.Optional;

/**
 * 도메인 포트: 영속성 기술에 독립적인 사용자 저장소 인터페이스
 */
public interface UserRepository {
    Optional<User> findByProviderAndProviderId(String provider, String providerId);
    Optional<User> findByEmail(String email);
    Optional<User> findById(Long id);
    User save(User user);
}



