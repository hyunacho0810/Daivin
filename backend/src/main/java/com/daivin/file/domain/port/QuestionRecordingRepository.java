package com.daivin.file.domain.port;

import com.daivin.file.infrastructure.persistence.entity.QuestionRecordingEntity;

import java.util.Optional;

public interface QuestionRecordingRepository {
    Optional<QuestionRecordingEntity> findByInterviewQuestionId(Long interviewQuestionId);
    QuestionRecordingEntity save(QuestionRecordingEntity e);
}
