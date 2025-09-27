package com.daivin.interview.application;

import com.daivin.catalog.query.CompanyQueryRepository;
import com.daivin.file.domain.port.QuestionRecordingRepository;
import com.daivin.file.infrastructure.persistence.entity.QuestionRecordingEntity;
import com.daivin.interview.domain.Interview;
import com.daivin.interview.domain.InterviewQuestion;
import com.daivin.interview.presentation.dto.InterviewListItemResponse;
import com.daivin.shared.cdn.CloudFrontUrlSignerService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InterviewListService {

    @PersistenceContext
    private EntityManager em;

    private final CompanyQueryRepository companyQueryRepository;
    private final com.daivin.interview.infrastructure.persistence.jpa.JpaJobRepository jobJpaRepository;
    private final QuestionRecordingRepository recordingRepository;
    private final CloudFrontUrlSignerService cfSigner;

    @Transactional(readOnly = true)
    public List<InterviewListItemResponse> listForUser(Long userId) {
        List<Interview> interviews = em.createQuery(
                        "select i from Interview i where i.userId = :uid order by i.createdAt desc",
                        Interview.class)
                .setParameter("uid", userId)
                .getResultList();

        if (interviews.isEmpty()) {
            return Collections.emptyList();
        }

        List<Long> interviewIds = interviews.stream().map(Interview::getId).toList();
        List<Object[]> results = em.createNativeQuery("select interview_id, overall_score from interview_evaluations where interview_id in (:ids)")
                .setParameter("ids", interviewIds)
                .getResultList();

        Map<Long, Integer> scoresMap = results.stream()
                .collect(Collectors.toMap(
                        r -> ((Number) r[0]).longValue(),
                        r -> r[1] == null ? null : ((Number) r[1]).intValue()
                ));

        return interviews.stream().map(i -> {
            String companyName = companyQueryRepository.getCompany(i.getCompanyId()).name();
            String jobName = jobJpaRepository.findById(i.getJobId()).map(j -> j.getName()).orElse(null);

            Long firstQuestionId = findFirstQuestionId(i.getId());
            String thumbUrl = null;
            if (firstQuestionId != null) {
                Optional<QuestionRecordingEntity> recOpt = recordingRepository.findByInterviewQuestionId(firstQuestionId);
                String thumbKey = recOpt.map(QuestionRecordingEntity::getThumbnailKey).orElse(null);
                if (thumbKey != null && !thumbKey.isBlank()) {
                    thumbUrl = cfSigner.sign(thumbKey, Duration.ofHours(1));
                }
            }

            return new InterviewListItemResponse(
                    i.getId(),
                    companyName,
                    jobName,
                    i.getFormSubmissionId(),
                    i.getInterviewType(),
                    i.getStatus(),
                    i.getTitle(),
                    i.getCreatedAt(),
                    thumbUrl,
                    scoresMap.get(i.getId())
            );
        }).toList();
    }

    private Long findFirstQuestionId(Long interviewId) {
        List<InterviewQuestion> list = em.createQuery(
                        "select q from InterviewQuestion q where q.interviewId = :iid order by q.position asc",
                        InterviewQuestion.class)
                .setParameter("iid", interviewId)
                .setMaxResults(1)
                .getResultList();
        return list.isEmpty() ? null : list.get(0).getId();
    }
}
