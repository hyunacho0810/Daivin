package com.daivin.interview.domain;

import java.util.Optional;

public interface InterviewQuestionRepository {
    Optional<InterviewQuestion> findNextPending(Long interviewId, QuestionOrigin origin);
    Optional<InterviewQuestion> findByIdAndInterviewId(Long questionId, Long interviewId);
    InterviewQuestion save(InterviewQuestion question);
}

