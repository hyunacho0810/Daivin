// application/submission/SubmissionCommandService.java
package com.daivin.submission.application;

import com.daivin.catalog.query.FormQueryRepository;
import com.daivin.interview.domain.Interview;
import com.daivin.notification.application.AfterCommitRunner;
import com.daivin.notification.application.NotificationAppService;
import com.daivin.notification.application.NotificationGateway;
import com.daivin.submission.domain.*;
import com.daivin.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class SubmissionCommandService {

    private final SubmissionRepository submissionRepository;
    private final FormQueryRepository formQueryRepository;

    private final NotificationGateway notify;
    private final AfterCommitRunner afterCommit;

    private final NotificationAppService notificationAppService;

    /** 회사 슬러그로 PUBLISHED 폼 버전을 찾아 초안 생성 */
    @Transactional
    public Submission createDraftByCompany(Long userId, String companySlug) {
        var form = formQueryRepository.getPublishedFormByCompanySlug(companySlug)
                .orElseThrow(() -> new NotFoundException("Form not found for company=" + companySlug));

        var sub = Submission.createDraft(userId, form.formVersionId(), form.formTitle());
        return submissionRepository.save(sub);
    }

    /** 임시 저장: 여러 답변 upsert */
    @Transactional
    public Submission saveDraft(Long submissionId, List<AnswerUpsert> answers) {
        var sub = submissionRepository.findByIdWithAnswers(submissionId)
                .orElseThrow(() -> new NotFoundException("Submission not found: " + submissionId));

        // 필요하면 here: 접근권한(userId) 체크

        for (var a : answers) {
            sub.saveOrUpdateAnswer(
                    a.questionId(),
                    a.text(),
                    a.number(),
                    a.date(),
                    a.json()
            );
        }
        return sub; // dirty checking
    }

    /** 제출: 필수 문항 검증 후 SUBMITTED 전환 */
    @Transactional
    public Submission submit(Long submissionId) {
        var sub = submissionRepository.findByIdWithAnswers(submissionId)
                .orElseThrow(() -> new NotFoundException("Submission not found: " + submissionId));

        Set<Long> requiredQ = formQueryRepository.getRequiredQuestionIds(sub.getFormVersionId());
        sub.submit(requiredQ);

//        notifySubmittedAfterCommit(sub);

        return sub;
    }

    /** 삭제 */
    @Transactional
    public void delete(Long submissionId) {
        submissionRepository.deleteById(submissionId);
    }

    // ===== Input structure for saving answers =====
    public record AnswerUpsert(
            Long questionId,
            String text,
            BigDecimal number,
            LocalDate date,
            String json
    ) {}

    // Draft 한 이후 빈 답변이 있는지 check
    @Transactional
    public Submission saveDraftAndSubmit(Long submissionId, List<AnswerUpsert> answers) {
        var sub = submissionRepository.findByIdWithAnswers(submissionId)
                .orElseThrow(() -> new NotFoundException("Submission not found: " + submissionId));

        for (var a : answers) {
            sub.saveOrUpdateAnswer(a.questionId(), a.text(), a.number(), a.date(), a.json());
        }
        Set<Long> requiredQ = formQueryRepository.getRequiredQuestionIds(sub.getFormVersionId());
        sub.submit(requiredQ);

//        notifySubmittedAfterCommit(sub);

        return sub;
    }

//    private void notifySubmittedAfterCommit(Submission sub) {
//        notificationAppService.createAndPushAfterCommit(
//                sub.getUserId(),
//                "SUBMISSION_SUBMITTED",
//                null,                           // interviewId 없으면 null
//                sub.getTitle(),                 // 필요 없으면 null
//                sub.getStatus().name(),
//                Map.of("submissionId", sub.getId())
//        );
//    }

}
