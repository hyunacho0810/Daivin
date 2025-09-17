package com.daivin.submission.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(
        name = "submission_answers",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_submission_question",
                columnNames = {"submission_id", "question_id"}
        )
)
public class SubmissionAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** FK: submission_id */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "submission_id", nullable = false,
            foreignKey = @ForeignKey(name = "fk_ans_submission"))
    private Submission submission;

    /** FK: form_questions.id */
    @Column(name = "question_id", nullable = false)
    private Long questionId;

    @Column(name = "answer_text", columnDefinition = "LONGTEXT")
    private String answerText;

    @Column(name = "answer_number", precision = 18, scale = 4)
    private BigDecimal answerNumber;

    @Column(name = "answer_date")
    private LocalDate answerDate;

    /** DB JSON 컬럼 (간단히 String으로 저장) */
    @Column(name = "answer_json", columnDefinition = "JSON")
    private String answerJson;

    /** 1 = 빈칸, 0 = 값 있음 (스키마 디폴트와 일치) */
    @Column(name = "is_blank", nullable = false)
    private boolean isBlank = true;

    protected SubmissionAnswer() { /* JPA */ }

    private SubmissionAnswer(Submission submission, Long questionId) {
        this.submission = submission;
        this.questionId = questionId;
        this.isBlank = true;
    }

    static SubmissionAnswer createBlank(Submission submission, Long questionId) {
        return new SubmissionAnswer(submission, questionId);
    }

    /** 도메인 규칙: setValues 시 isBlank 자동 계산 */
    void setValues(String text, BigDecimal number, LocalDate date, String json) {
        this.answerText   = normalizeText(text);
        this.answerNumber = number;
        this.answerDate   = date;
        this.answerJson   = normalizeJson(json);
        this.isBlank      = (this.answerText == null &&
                this.answerNumber == null &&
                this.answerDate == null &&
                this.answerJson == null);
    }

    // --- getters ---
    public Long getId() { return id; }
    public Submission getSubmission() { return submission; }
    public Long getQuestionId() { return questionId; }
    public String getAnswerText() { return answerText; }
    public BigDecimal getAnswerNumber() { return answerNumber; }
    public LocalDate getAnswerDate() { return answerDate; }
    public String getAnswerJson() { return answerJson; }
    public boolean isBlank() { return isBlank; }

    // --- normalization helpers (간단 버전) ---
    private static String normalizeText(String s) {
        if (s == null) return null;
        String trimmed = s.trim();
        if (trimmed.isEmpty()) return null;
        // 리치텍스트 에디터의 "빈 값" 패턴들을 간단히 제거
        String stripped = trimmed
                .replaceAll("(?i)<p><br\\s*/?></p>", "")
                .replaceAll("(?i)<div><br\\s*/?></div>", "")
                .replaceAll("(?i)<br\\s*/?>", "")
                .trim();
        return stripped.isEmpty() ? null : s; // 원문 유지가 필요하면 s, 정규화 텍스트를 저장하려면 stripped 반환
    }

    private static String normalizeJson(String json) {
        if (json == null) return null;
        String t = json.trim();
        if (t.isEmpty() || "[]".equals(t) || "{}".equals(t)) return null;
        return json;
    }
}
