package com.daivin.file.infrastructure.persistence.repository;

// infrastructure/persistence/repository/JpaQuestionRecordingRepository.java

import com.daivin.file.domain.port.QuestionRecordingRepository;
import com.daivin.file.infrastructure.persistence.entity.QuestionRecordingEntity;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class JpaQuestionRecordingRepository implements QuestionRecordingRepository {

    private final SpringDataQuestionRecordingJpa jpa;

    @Override
    public Optional<QuestionRecordingEntity> findByInterviewQuestionId(Long interviewQuestionId) {
        return jpa.findByInterviewQuestionId(interviewQuestionId);
    }

    @Override
    public QuestionRecordingEntity save(QuestionRecordingEntity e) {
        return jpa.save(e);
    }
}
