package com.daivin.file.infrastructure.persistence.service;

// infrastructure/persistence/service/InterviewQuestionCheckerJpa.java

import com.daivin.file.domain.InterviewQuestionChecker;
import com.daivin.file.infrastructure.persistence.repository.SpringDataInterviewQuestionJpa;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class InterviewQuestionCheckerJpa implements InterviewQuestionChecker {

    private final SpringDataInterviewQuestionJpa questionJpa;

    @Override
    public void ensureQuestionBelongsToInterview(Long interviewId, Long questionId) {
        boolean ok = questionJpa.existsByIdAndInterviewId(questionId, interviewId);
        if (!ok) {
            throw new IllegalArgumentException("InterviewQuestion not found for interviewId=" + interviewId + ", questionId=" + questionId);
        }
    }
}

