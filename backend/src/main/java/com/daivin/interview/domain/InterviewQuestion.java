package com.daivin.interview.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "interview_questions",
        uniqueConstraints = @UniqueConstraint(name = "uk_interview_question_order", columnNames = {"interview_id", "position"}),
        indexes = {
                @Index(name = "idx_followup_parent", columnList = "interview_id, parent_question_id"),
                @Index(name = "idx_ivq_state_pos", columnList = "interview_id, state, position")
        }
)
public class InterviewQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "interview_id", nullable = false)
    private Long interviewId;

    @Enumerated(EnumType.STRING)
    @Column(name = "origin", nullable = false, length = 16)
    private QuestionOrigin origin;

    @Column(name = "parent_question_id")
    private Long parentQuestionId;

    @Column(name = "position", nullable = false)
    private Integer position;

    @Column(name = "question_text", columnDefinition = "LONGTEXT", nullable = false)
    private String questionText;

    @Enumerated(EnumType.STRING)
    @Column(name = "state", nullable = false, length = 16)
    private QuestionState state = QuestionState.PENDING;

    protected InterviewQuestion() { /* JPA */ }

    private InterviewQuestion(Long interviewId,
                              QuestionOrigin origin,
                              Long parentQuestionId,
                              Integer position,
                              String questionText) {
        this.interviewId = interviewId;
        this.origin = origin;
        this.parentQuestionId = parentQuestionId;
        this.position = position;
        this.questionText = questionText;
        this.state = QuestionState.PENDING;
    }

    public static InterviewQuestion create(Long interviewId,
                                           QuestionOrigin origin,
                                           Long parentQuestionId,
                                           Integer position,
                                           String questionText) {
        return new InterviewQuestion(interviewId, origin, parentQuestionId, position, questionText);
    }

    public Long getId() { return id; }
    public Long getInterviewId() { return interviewId; }
    public QuestionOrigin getOrigin() { return origin; }
    public Long getParentQuestionId() { return parentQuestionId; }
    public Integer getPosition() { return position; }
    public String getQuestionText() { return questionText; }
    public QuestionState getState() { return state; }

    public void setState(QuestionState state) { this.state = state; }
}


