package com.daivin.interview.domain;

import com.daivin.shared.jpa.UuidBinaryConverter;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "interviews",
        indexes = {
                @Index(name = "idx_interviews_user_created", columnList = "user_id, created_at"),
                @Index(name = "idx_interviews_status", columnList = "status")
        },
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_interviews_session_id", columnNames = {"session_id"})
        }
)
public class Interview {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** 외부 공유/라우팅용 불투명 식별자: BINARY(16) */
    @Column(name = "session_id", nullable = false, columnDefinition = "BINARY(16)")
    @Convert(converter = UuidBinaryConverter.class)
    private UUID sessionId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "company_id", nullable = false)
    private Long companyId;

    @Column(name = "job_id", nullable = false)
    private Long jobId;

    @Column(name = "form_submission_id", nullable = false)
    private Long formSubmissionId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 16)
    private InterviewStatus status = InterviewStatus.UPLOADED;

    // 재시도 관련 컬럼
    @Column(name = "analysis_retry_count", nullable = false)
    private int analysisRetryCount = 0;

    @Column(name = "analysis_last_error")
    private String analysisLastError;

    @Column(name = "analysis_next_retry_at")
    private LocalDateTime analysisNextRetryAt;

    @Column(name = "interview_type", nullable = false)
    private int interviewType; // 1=직무, 2=인성 (DB TinyInt)

    @Column(name = "title", nullable = false, length = 128)
    private String title;

    @Column(name = "seed_ready", nullable = false)
    private boolean seedReady = false;

    @Column(name = "seed_count", nullable = false)
    private int seedCount = 0;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    protected Interview() { /* JPA */ }

    private Interview(UUID sessionId,
                      Long userId,
                      Long companyId,
                      Long jobId,
                      Long formSubmissionId,
                      int interviewType,
                      String title) {
        this.sessionId = Objects.requireNonNull(sessionId);
        this.userId = Objects.requireNonNull(userId);
        this.companyId = Objects.requireNonNull(companyId);
        this.jobId = Objects.requireNonNull(jobId);
        this.formSubmissionId = Objects.requireNonNull(formSubmissionId);
        this.interviewType = interviewType;
        this.title = Objects.requireNonNull(title);
        this.status = InterviewStatus.UPLOADED;
        this.seedReady = false;
    }

    public static Interview create(Long userId, Long companyId, Long jobId,
                                   Long formSubmissionId, int interviewType, String title) {
        UUID sid = UUID.randomUUID();
        return new Interview(sid, userId, companyId, jobId, formSubmissionId, interviewType, title);
    }

    public Long getId() { return id; }
    public UUID getSessionId() { return sessionId; }
    public Long getUserId() { return userId; }
    public Long getCompanyId() { return companyId; }
    public Long getJobId() { return jobId; }
    public Long getFormSubmissionId() { return formSubmissionId; }
    public InterviewStatus getStatus() { return status; }
    public int getInterviewType() { return interviewType; }
    public String getTitle() { return title; }
    public boolean isSeedReady() { return seedReady; }
    public int getSeedCount() { return seedCount; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public void setStatus(InterviewStatus status) { this.status = status; }
    public void setSeedReady(boolean seedReady) { this.seedReady = seedReady; }

    public int getAnalysisRetryCount() { return analysisRetryCount; }
    public void setAnalysisRetryCount(int analysisRetryCount) { this.analysisRetryCount = analysisRetryCount; }
    public String getAnalysisLastError() { return analysisLastError; }
    public void setAnalysisLastError(String analysisLastError) { this.analysisLastError = analysisLastError; }
    public LocalDateTime getAnalysisNextRetryAt() { return analysisNextRetryAt; }
    public void setAnalysisNextRetryAt(LocalDateTime analysisNextRetryAt) { this.analysisNextRetryAt = analysisNextRetryAt; }
}


