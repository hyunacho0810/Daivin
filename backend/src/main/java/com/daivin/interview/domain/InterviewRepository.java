package com.daivin.interview.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * 도메인 포트: 인터뷰 저장소
 */
public interface InterviewRepository {
    Interview save(Interview interview);
    Optional<Interview> findBySessionId(UUID sessionId);
    Optional<Interview> findById(Long id);
    long countByUserId(Long userId);
    List<Interview> findByUserId(Long userId);
    void deleteById(Long id);
}


