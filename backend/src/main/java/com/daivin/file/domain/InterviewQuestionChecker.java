package com.daivin.file.domain;

public interface InterviewQuestionChecker {
    void ensureQuestionBelongsToInterview(Long interviewId, Long questionId);
}
