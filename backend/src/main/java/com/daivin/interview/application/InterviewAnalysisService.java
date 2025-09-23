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
        String companyValuesRaw = safe(companyQueryRepository.getCompanyValues(interview.getCompanyId()));
        List<String> companyValues = splitToList(companyValuesRaw);

        Job job = jobRepository.findById(interview.getJobId())
                .orElseThrow(() -> new IllegalArgumentException("Job not found: " + interview.getJobId()));

        Submission submission = submissionQueryService.getOne(interview.getFormSubmissionId(), true);
        String coverLetter = buildResumeText(submission);

        // Build questions with videoUrl (local path)
        List<InterviewQuestion> questions = questionRepository
                .findAllByInterviewIdOrderByPositionAsc(interview.getId());

        String base = Optional.ofNullable(System.getenv("MEDIA_SHARED_DIR")).filter(s -> !s.isBlank()).orElse(DEFAULT_MEDIA_BASE);
        long deadline = System.currentTimeMillis() + Duration.ofSeconds(6).toMillis();

        List<Map<String, Object>> questionPayloads = new ArrayList<>();
        for (InterviewQuestion q : questions) {
            QuestionRecordingEntity rec = waitForRecording(q.getId(), deadline);

            String fileKey;
            if (rec != null && rec.getFileKey() != null && !rec.getFileKey().isBlank()) {
                fileKey = rec.getFileKey();
            } else {
                // Fallback: deterministic path
                fileKey = String.format("%s/%d/%d.mp4", RECORDINGS_PREFIX, interview.getId(), q.getId());
            }

            String videoPath = Path.of(base).resolve(fileKey).toString();
            Map<String, Object> qObj = new HashMap<>();
            qObj.put("questionId", q.getId());
            qObj.put("questionText", q.getQuestionText());
            qObj.put("videoUrl", videoPath);
            questionPayloads.add(qObj);
        }

        // Build final payload for FastAPI
        java.util.Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("interviewId", String.valueOf(interview.getId()));

        java.util.Map<String, Object> jobInfo = new LinkedHashMap<>();
        jobInfo.put("jobTitle", job.getName());
        jobInfo.put("requiredSkills", java.util.List.of()); // 스키마 요구로 빈 리스트 제공
        payload.put("jobInfo", jobInfo);

        payload.put("questions", questionPayloads);
        payload.put("coverLetter", coverLetter);

        java.util.Map<String, Object> companyInfo = new LinkedHashMap<>();
        companyInfo.put("companyName", company.name());
        companyInfo.put("companyValues", companyValues);
        companyInfo.put("jobDescription", job.getJobDescription());
        payload.put("companyInfo", companyInfo);

        payload.put("interviewType", interview.getInterviewType());
        payload.put("userId", String.valueOf(interview.getUserId()));

        // Update status -> ANALYZING
        interview.setStatus(InterviewStatus.ANALYZING);
        interviewRepository.save(interview);

        // Call FastAPI
        java.util.Map<String, Object> resp = externalQuestionClient.analyzeInterview(payload);
        return resp == null ? java.util.Map.of() : resp;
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

    private static List<String> splitToList(String csv) {
        if (csv == null || csv.isBlank()) return java.util.List.of();
        return Arrays.stream(csv.split(","))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .collect(Collectors.toList());
    }
}


