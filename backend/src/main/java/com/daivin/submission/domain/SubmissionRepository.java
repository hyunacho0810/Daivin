package com.daivin.submission.domain;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Optional;

public interface SubmissionRepository {

    Submission save(Submission agg);

    Optional<Submission> findById(Long id);

    /** answers 컬렉션까지 함께 가져와야 하는 화면이 있다면 별도 제공 */
    Optional<Submission> findByIdWithAnswers(Long id);

    void deleteById(Long id);

    Page<Submission> findPageByUser(Long userId, Pageable pageable);
}
