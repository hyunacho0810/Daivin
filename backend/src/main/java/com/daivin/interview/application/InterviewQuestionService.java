package com.daivin.interview.application;

import com.daivin.interview.domain.*;
import com.daivin.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class InterviewQuestionService {

    private final InterviewRepository interviewRepository;
    private final InterviewQuestionRepository questionRepository;

    @Transactional(readOnly = true)
    public Optional<InterviewQuestion> getNextQuestion(UUID sessionId, Long currentUserId, QuestionOrigin origin) {
        Interview interview = interviewRepository.findBySessionId(sessionId)
                .orElseThrow(() -> new NotFoundException("Interview not found"));
        if (!interview.getUserId().equals(currentUserId)) {
            throw new NotFoundException("Interview not found");
        }
        return questionRepository.findNextPending(interview.getId(), origin);
    }

    @Transactional
    public void markAnswered(UUID sessionId, Long currentUserId, Long questionId) {
        Interview interview = interviewRepository.findBySessionId(sessionId)
                .orElseThrow(() -> new NotFoundException("Interview not found"));
        if (!interview.getUserId().equals(currentUserId)) {
            throw new NotFoundException("Interview not found");
        }
        InterviewQuestion q = questionRepository.findByIdAndInterviewId(questionId, interview.getId())
                .orElseThrow(() -> new NotFoundException("Question not found"));
        q.setState(QuestionState.ANSWERED);
        questionRepository.save(q);
    }
}


