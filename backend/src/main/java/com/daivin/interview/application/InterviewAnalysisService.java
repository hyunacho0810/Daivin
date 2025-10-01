package com.daivin.interview.application;

import com.daivin.catalog.query.CompanyQueryRepository;
import com.daivin.file.domain.port.QuestionRecordingRepository;
import com.daivin.file.infrastructure.persistence.entity.QuestionRecordingEntity;
import com.daivin.interview.domain.*;
import com.daivin.interview.infrastructure.persistence.jpa.JpaJobRepository;
import com.daivin.shared.error.NotFoundException;
import com.daivin.submission.application.SubmissionQueryService;
import com.daivin.submission.domain.Submission;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.Scheduled;

import java.nio.file.Path;
import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InterviewAnalysisService {

    private final InterviewRepository interviewRepository;
    private final InterviewQuestionRepository questionRepository;
    private final QuestionRecordingRepository recordingRepository;
    private final CompanyQueryRepository companyQueryRepository;
    private final JpaJobRepository jobRepository;
    private final SubmissionQueryService submissionQueryService;
    private final ExternalQuestionClient externalQuestionClient;

    private static final String DEFAULT_MEDIA_BASE = "/shared/media";
    private static final String RECORDINGS_PREFIX = "recordings";

    @Transactional
    public java.util.Map<String, Object> triggerAnalyze(java.util.UUID sessionId, Long currentUserId) {
        Interview interview = interviewRepository.findBySessionId(sessionId)
                .orElseThrow(() -> new NotFoundException("Interview not found"));
        if (!interview.getUserId().equals(currentUserId)) {
            throw new NotFoundException("Interview not found");
        }

        // Load dependencies
        var company = companyQueryRepository.getCompany(interview.getCompanyId());
        String companyValues = safe(companyQueryRepository.getCompanyValues(interview.getCompanyId()));

        Job job = jobRepository.findById(interview.getJobId())
                .orElseThrow(() -> new IllegalArgumentException("Job not found: " + interview.getJobId()));

        Submission submission = submissionQueryService.getOne(interview.getFormSubmissionId(), true);
        String coverLetter = buildResumeText(submission);

        // Build questions with videoUrl (local path)
        List<InterviewQuestion> questions = questionRepository
                .findAllByInterviewIdOrderByPositionAsc(interview.getId());

        String base = Optional.ofNullable(System.getenv("MEDIA_SHARED_DIR")).filter(s -> !s.isBlank()).orElse(DEFAULT_MEDIA_BASE);
        long deadline = System.currentTimeMillis() + Duration.ofMinutes(5).toMillis();

        List<Map<String, Object>> questionPayloads = new ArrayList<>();
        boolean allReady = true;
        for (InterviewQuestion q : questions) {
            QuestionRecordingEntity rec = waitForRecording(q.getId(), deadline);

            String fileKey;
            if (rec != null && rec.getFileKey() != null && !rec.getFileKey().isBlank()) {
                fileKey = rec.getFileKey();
            } else {
                // Fallback: deterministic path
                fileKey = String.format("%s/%d/%d.mp4", RECORDINGS_PREFIX, interview.getId(), q.getId());
            }

            java.nio.file.Path videoFile = Path.of(base).resolve(fileKey);
            if (!java.nio.file.Files.exists(videoFile)) {
                allReady = false;
                break;
            }

            String videoPath = videoFile.toString();
            Map<String, Object> qObj = new HashMap<>();
            qObj.put("questionId", q.getId());
            qObj.put("questionText", q.getQuestionText());
            qObj.put("videoUrl", videoPath);
            questionPayloads.add(qObj);
        }

        if (!allReady) {
            int cnt = Math.max(0, interview.getAnalysisRetryCount()) + 1;
            interview.setAnalysisRetryCount(cnt);
            interview.setAnalysisLastError("recordings not ready");
            long backoffMin = Math.min(60, (long) Math.pow(2, cnt));
            interview.setAnalysisNextRetryAt(java.time.LocalDateTime.now().plusMinutes(backoffMin));
            if (cnt >= Integer.parseInt(System.getenv().getOrDefault("ANALYZE_MAX_RETRY", "3"))) {
                interview.setStatus(InterviewStatus.EXHAUSTED);
            } else {
                interview.setStatus(InterviewStatus.FAILED);
            }
            interviewRepository.save(interview);
            return java.util.Map.of(
                    "status", interview.getStatus().name(),
                    "reason", "recordings not ready"
            );
        }

        // Build final payload for FastAPI
        java.util.Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("interviewId", interview.getId());

        java.util.Map<String, Object> jobInfo = new LinkedHashMap<>();
        jobInfo.put("jobTitle", job.getName());
        jobInfo.put("jobDescription", job.getJobDescription());
        payload.put("jobInfo", jobInfo);

        payload.put("questions", questionPayloads);
        payload.put("coverLetter", coverLetter);

        java.util.Map<String, Object> companyInfo = new LinkedHashMap<>();
        companyInfo.put("companyName", company.name());
        companyInfo.put("companyValues", companyValues);
        payload.put("companyInfo", companyInfo);

        payload.put("interviewType", interview.getInterviewType());
        payload.put("userId", interview.getUserId());

        // Update status -> ANALYZING (모든 영상 준비 완료 시에만)
        interview.setStatus(InterviewStatus.ANALYZING);
        interviewRepository.save(interview);

        // Call FastAPI
        java.util.Map<String, Object> resp = externalQuestionClient.analyzeInterview(payload);
        return resp == null ? java.util.Map.of() : resp;
    }

    /**
     * 주기적으로 FAILED 상태 인터뷰를 재시도한다.
     * - 가장 오래된 것부터 최대 10개까지 재요청
     * - 상태를 ANALYZING으로 전환 후 기존 분석 파이프라인 호출
     */
    @Scheduled(fixedDelayString = "${analysis.retryFailed.fixedDelayMs:1800000}") // 기본 30분 간격
    @Transactional
    public void retryFailedAnalyses() {
        int maxRetry = Integer.parseInt(System.getenv().getOrDefault("ANALYZE_MAX_RETRY", "3"));
        var repoImpl = (com.daivin.interview.infrastructure.persistence.jpa.JpaInterviewRepositoryImpl) interviewRepository;

        // 1) ANALYZING 상태에서 오래 멈춘(interrupted) 케이스 스윕 → FAILED 전환 및 백오프
        int analyzingTimeoutMin = Integer.parseInt(System.getenv().getOrDefault("ANALYZE_ANALYZING_TIMEOUT_MINUTES", "30"));
        java.time.LocalDateTime olderThan = java.time.LocalDateTime.now().minusMinutes(analyzingTimeoutMin);
        var staleAnalyzing = repoImpl.findAnalyzingStale(20, olderThan);
        for (Interview iv : staleAnalyzing) {
            try {
                int cnt = Math.max(0, iv.getAnalysisRetryCount()) + 1;
                iv.setAnalysisRetryCount(cnt);
                iv.setAnalysisLastError("stuck in ANALYZING");
                long backoffMin = Math.min(60, (long) Math.pow(2, cnt));
                iv.setAnalysisNextRetryAt(java.time.LocalDateTime.now().plusMinutes(backoffMin));
                if (cnt >= Integer.parseInt(System.getenv().getOrDefault("ANALYZE_MAX_RETRY", "3"))) {
                    iv.setStatus(InterviewStatus.EXHAUSTED);
                } else {
                    iv.setStatus(InterviewStatus.FAILED);
                }
                interviewRepository.save(iv);
            } catch (Exception ignore) {
                // no-op
            }
        }

        // 2) FAILED 중 재시도 시각 도래 + 재시도 한도 미만 → 재요청 진행
        var failed = repoImpl.findFailedEligibleForRetry(10, maxRetry);
        for (Interview iv : failed) {
            try {
                // 권한 컨텍스트 없이 내부 호출: userId 검사 생략 버전이 없으므로 직접 구성하여 호출
                var company = companyQueryRepository.getCompany(iv.getCompanyId());
                String companyValues = safe(companyQueryRepository.getCompanyValues(iv.getCompanyId()));

                Job job = jobRepository.findById(iv.getJobId())
                        .orElseThrow(() -> new IllegalArgumentException("Job not found: " + iv.getJobId()));

                Submission submission = submissionQueryService.getOne(iv.getFormSubmissionId(), true);
                String coverLetter = buildResumeText(submission);

                List<InterviewQuestion> questions = questionRepository
                        .findAllByInterviewIdOrderByPositionAsc(iv.getId());

                String base = Optional.ofNullable(System.getenv("MEDIA_SHARED_DIR")).filter(s -> !s.isBlank()).orElse(DEFAULT_MEDIA_BASE);
                long deadline = System.currentTimeMillis() + Duration.ofMinutes(5).toMillis();
                List<Map<String, Object>> questionPayloads = new ArrayList<>();
                boolean allReady = true;
                for (InterviewQuestion q : questions) {
                    QuestionRecordingEntity rec = waitForRecording(q.getId(), deadline);

                    String fileKey;
                    if (rec != null && rec.getFileKey() != null && !rec.getFileKey().isBlank()) {
                        fileKey = rec.getFileKey();
                    } else {
                        fileKey = String.format("%s/%d/%d.mp4", RECORDINGS_PREFIX, iv.getId(), q.getId());
                    }

                    java.nio.file.Path videoFile = Path.of(base).resolve(fileKey);
                    if (!java.nio.file.Files.exists(videoFile)) {
                        allReady = false;
                        break;
                    }

                    String videoPath = videoFile.toString();
                    Map<String, Object> qObj = new HashMap<>();
                    qObj.put("questionId", q.getId());
                    qObj.put("questionText", q.getQuestionText());
                    qObj.put("videoUrl", videoPath);
                    questionPayloads.add(qObj);
                }

                if (!allReady) {
                    int newCnt = Math.max(0, iv.getAnalysisRetryCount()) + 1;
                    iv.setAnalysisRetryCount(newCnt);
                    iv.setAnalysisLastError("recordings not ready");
                    long backoffMin = Math.min(60, (long) Math.pow(2, newCnt));
                    iv.setAnalysisNextRetryAt(java.time.LocalDateTime.now().plusMinutes(backoffMin));
                    if (newCnt >= Integer.parseInt(System.getenv().getOrDefault("ANALYZE_MAX_RETRY", "3"))) {
                        iv.setStatus(InterviewStatus.EXHAUSTED);
                    } else {
                        iv.setStatus(InterviewStatus.FAILED);
                    }
                    interviewRepository.save(iv);
                    continue;
                }

                java.util.Map<String, Object> payload = new LinkedHashMap<>();
                payload.put("interviewId", iv.getId());

                java.util.Map<String, Object> jobInfo = new LinkedHashMap<>();
                jobInfo.put("jobTitle", job.getName());
                jobInfo.put("jobDescription", job.getJobDescription());
                payload.put("jobInfo", jobInfo);

                payload.put("questions", questionPayloads);
                payload.put("coverLetter", coverLetter);

                java.util.Map<String, Object> companyInfo = new LinkedHashMap<>();
                companyInfo.put("companyName", company.name());
                companyInfo.put("companyValues", companyValues);
                payload.put("companyInfo", companyInfo);

                payload.put("interviewType", iv.getInterviewType());
                payload.put("userId", iv.getUserId());

                iv.setStatus(InterviewStatus.ANALYZING);
                iv.setAnalysisLastError(null);
                interviewRepository.save(iv);

                externalQuestionClient.analyzeInterview(payload);
            } catch (Exception e) {
                // 실패 시 카운트 증가 및 다음 재시도 시각 설정(지수 백오프)
                int newCnt = Math.max(0, iv.getAnalysisRetryCount()) + 1;
                iv.setAnalysisRetryCount(newCnt);
                iv.setAnalysisLastError(e.getMessage());
                long backoffMin = Math.min(60, (long) Math.pow(2, newCnt)); // 2,4,8,... 최대 60분
                iv.setAnalysisNextRetryAt(java.time.LocalDateTime.now().plusMinutes(backoffMin));
                if (newCnt >= Integer.parseInt(System.getenv().getOrDefault("ANALYZE_MAX_RETRY", "3"))) {
                    iv.setStatus(InterviewStatus.EXHAUSTED);
                } else {
                    iv.setStatus(InterviewStatus.FAILED);
                }
                interviewRepository.save(iv);
                org.slf4j.LoggerFactory.getLogger(InterviewAnalysisService.class)
                        .warn("Retry analyze failed for interview {}: {} (retryCount={})", iv.getId(), e.getMessage(), newCnt);
            }
        }
    }

    private QuestionRecordingEntity waitForRecording(Long questionId, long deadlineMs) {
        QuestionRecordingEntity rec = null;
        do {
            rec = recordingRepository.findByInterviewQuestionId(questionId).orElse(null);
            if (rec != null && rec.getFileKey() != null && !rec.getFileKey().isBlank()) {
                return rec;
            }
            try { Thread.sleep(200); } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); break; }
        } while (System.currentTimeMillis() < deadlineMs);
        return rec; // may be null
    }

    private static String buildResumeText(Submission submission) {
        return submission.getAnswers().stream()
                .map(a -> safe(a.getAnswerText()))
                .filter(s -> s != null && !s.isBlank())
                .collect(Collectors.joining("\n\n"));
    }

    private static String safe(String s) { return s == null ? "" : s; }

    // no-op (kept for future use)
}


