// application/submission/SubmissionQueryService.java
package com.daivin.submission.application;

import com.daivin.catalog.query.FormQueryRepository;
import com.daivin.submission.domain.Submission;
import com.daivin.submission.domain.SubmissionRepository;
import com.daivin.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SubmissionQueryService {

    private final SubmissionRepository submissionRepository;
    private final FormQueryRepository formQueryRepository;

    @Transactional(readOnly = true)
    public Submission getOne(Long submissionId, boolean withAnswers) {
        return (withAnswers
                ? submissionRepository.findByIdWithAnswers(submissionId)
                : submissionRepository.findById(submissionId))
                .orElseThrow(() -> new NotFoundException("Submission not found: " + submissionId));
    }

    @Transactional(readOnly = true)
    public Page<Submission> listByUser(Long userId, Pageable pageable) {
        return submissionRepository.findPageByUser(userId, pageable);
    }

    @Transactional(readOnly = true)
    public FormQueryRepository.FormView getFormView(Long formVersionId) {
        return formQueryRepository.getFormView(formVersionId);
    }
}
