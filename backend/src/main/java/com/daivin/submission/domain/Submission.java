package com.daivin.submission.domain;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Entity
@Table(name = "form_submissions",
        indexes = @Index(name = "idx_submissions_user", columnList = "user_id, form_version_id")
)
public class Submission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private static final long TITLE_QUESTION_ID = 1L;


    /** FK: users.id */
    @Column(name = "user_id", nullable = false)
    private Long userId;

    /** FK: form_versions.id */
    @Column(name = "form_version_id", nullable = false)
    private Long formVersionId;

    @Column(nullable = false, length = 128)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 16)
    private SubmissionStatus status = SubmissionStatus.DRAFT;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;

    @OneToMany(
            mappedBy = "submission",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    private List<SubmissionAnswer> answers = new ArrayList<>();

    protected Submission() { /* JPA */ }

    private Submission(Long userId, Long formVersionId, String title) {
        this.userId = Objects.requireNonNull(userId);
        this.formVersionId = Objects.requireNonNull(formVersionId);
        this.title = Objects.requireNonNull(title);
        this.status = SubmissionStatus.DRAFT;
    }

    /** 팩토리: DRAFT 초안 생성 */
    public static Submission createDraft(Long userId, Long formVersionId, String title) {
        return new Submission(userId, formVersionId, title);
    }

    // -------------------- 도메인 동작 --------------------

    /** 질문에 대한 답변 upsert (빈칸은 null로 전달). */
    public void saveOrUpdateAnswer(
            Long questionId,
            String text,
            BigDecimal number,
            LocalDate date,
            String json
    ) {
//        assertDraft();
        SubmissionAnswer answer = findAnswer(questionId)
                .orElseGet(() -> {
                    SubmissionAnswer a = SubmissionAnswer.createBlank(this, questionId);
                    answers.add(a);
                    return a;
                });
        answer.setValues(text, number, date, json);

        // 제목 동기화: questionId == 1 이고 정규화 결과가 빈칸이 아닐 때만 제목 갱신
        if (Objects.equals(questionId, TITLE_QUESTION_ID)) {
            String normalized = answer.getAnswerText(); // setValues 이후 정규화된 값
            if (normalized != null && !normalized.isBlank()) {
                this.changeTitle(normalized); // changeTitle은 assertDraft + trim 수행
            }
            // 비워진 경우엔 기존 제목을 유지 (원하면 여기서 기본 제목으로 되돌리는 로직 추가)
        }
    }

    /** 특정 질문의 답변 삭제 (빈칸으로 초기화와 동일 효과) */
    public void removeAnswer(Long questionId) {
//        assertDraft();
        answers.removeIf(a -> a.getQuestionId().equals(questionId));
    }

    /** 제출: 필수 문항이 모두 isBlank=false여야 한다. */
    public void submit(Set<Long> requiredQuestionIds) {
//        assertDraft();
        List<Long> missing = requiredQuestionIds.stream()
                .filter(this::isBlank) // 해당 question이 비어있으면 true
                .toList();

        if (!missing.isEmpty()) {
            throw new IllegalStateException("필수 문항 누락: " + missing);
        }
        this.status = SubmissionStatus.SUBMITTED;
        this.submittedAt = LocalDateTime.now();
    }

    /** helpers */
    private Optional<SubmissionAnswer> findAnswer(Long questionId) {
        return answers.stream().filter(a -> Objects.equals(a.getQuestionId(), questionId)).findFirst(); // NPE 방지
    }

    private boolean isBlank(Long questionId) {
        return findAnswer(questionId).map(SubmissionAnswer::isBlank).orElse(true);
    }

    private void assertDraft() {
        if (this.status != SubmissionStatus.DRAFT) {
            throw new IllegalStateException("SUBMITTED 상태에서는 수정할 수 없습니다.");
        }
    }

    // -------------------- getters --------------------
    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public Long getFormVersionId() { return formVersionId; }
    public String getTitle() { return title; }
    public SubmissionStatus getStatus() { return status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public LocalDateTime getSubmittedAt() { return submittedAt; }
    public List<SubmissionAnswer> getAnswers() { return Collections.unmodifiableList(answers); }

    // 제목 변경 정도는 허용(초안일 때만)
    public void changeTitle(String title) {
//        assertDraft();
        this.title = Objects.requireNonNull(title).trim();
    }
}
