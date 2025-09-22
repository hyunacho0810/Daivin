package com.daivin.interview.application;

import com.daivin.catalog.query.CompanyQueryRepository;
import com.daivin.catalog.query.FormQueryRepository;
import com.daivin.interview.domain.Job;
import com.daivin.interview.domain.JobRepository;
import com.daivin.submission.application.SubmissionQueryService;
import com.daivin.submission.domain.Submission;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InterviewSeedService {

    private final SubmissionQueryService submissionQueryService;
    private final FormQueryRepository formQueryRepository;
    private final CompanyQueryRepository companyQueryRepository;
    private final JobRepository jobRepository;
    private final ExternalQuestionClient externalQuestionClient;

    @Transactional(readOnly = true)
    public com.daivin.interview.application.dto.FastApiGenerateResponse requestSeedQuestions(Long companyId,
                                                                                             Long jobId,
                                                                                             Long formSubmissionId,
                                                                                             int interviewType) {
        Submission submission = submissionQueryService.getOne(formSubmissionId, true);

        // formVersion -> 회사ID 매핑은 이미 인터뷰 생성 파라미터로 companyId가 들어오므로 바로 사용
        var company = companyQueryRepository.getCompany(companyId);
        Job job = jobRepository.findByCompanyId(companyId).stream()
                .filter(j -> j.getId().equals(jobId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Job not found: " + jobId));

        String resumeText = buildResumeText(submission);

        Map<String, Object> payload = new HashMap<>();
        payload.put("company_id", company.name());
        payload.put("job_id", job.getName());
        payload.put("interview_type", interviewType);
        payload.put("resume_text", resumeText);
        payload.put("cd", company.description());
        payload.put("jd", job.getJobDescription());

        return externalQuestionClient.generateQuestions(payload);
    }

    private static String buildResumeText(Submission submission) {
        return submission.getAnswers().stream()
                .map(a -> safe(a.getAnswerText()))
                .filter(s -> s != null && !s.isBlank())
                .collect(Collectors.joining("\n\n"));
    }

    private static String safe(String s) { return s == null ? "" : s; }
}


