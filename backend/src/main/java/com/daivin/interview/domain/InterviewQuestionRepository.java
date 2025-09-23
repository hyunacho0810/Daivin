package com.daivin.interview.domain;

import java.util.Optional;
import java.util.List;

public interface InterviewQuestionRepository {
    Optional<InterviewQuestion> findNextPending(Long interviewId, QuestionOrigin origin);
    Optional<InterviewQuestion> findByIdAndInterviewId(Long questionId, Long interviewId);
    InterviewQuestion save(InterviewQuestion question);
    List<InterviewQuestion> findAllByInterviewIdOrderByPositionAsc(Long interviewId);
    Integer findMaxPositionByInterviewId(Long interviewId);
}

