package com.daivin.submission.domain;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SubmissionRepository {

    Submission save(Submission agg);

    Optional<Submission> findById(Long id);

    Optional<Submission> findByIdWithAnswers(Long id);

    void deleteById(Long id);

    Page<Submission> findPageByUser(Long userId, Pageable pageable);

    long countByUserId(Long userId);

    // ✅ 원복: companyId 없이 커서 페이징
    List<Submission> findByUserAfter(Long userId,
                                     LocalDateTime cursorUpdatedAt,
                                     Long cursorId,
                                     int size);
}