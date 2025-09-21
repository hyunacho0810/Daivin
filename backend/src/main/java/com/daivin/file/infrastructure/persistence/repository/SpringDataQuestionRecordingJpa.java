package com.daivin.file.infrastructure.persistence.repository;

// infrastructure/persistence/repository/SpringDataQuestionRecordingJpa.java

import com.daivin.file.infrastructure.persistence.entity.QuestionRecordingEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SpringDataQuestionRecordingJpa extends JpaRepository<QuestionRecordingEntity, Long> {
    Optional<QuestionRecordingEntity> findByInterviewQuestionId(Long interviewQuestionId);
}

