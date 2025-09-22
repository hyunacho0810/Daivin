package com.daivin.file.infrastructure.persistence.repository;

// infrastructure/persistence/repository/SpringDataInterviewQuestionJpa.java

import com.daivin.file.infrastructure.persistence.entity.InterviewQuestionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SpringDataInterviewQuestionJpa extends JpaRepository<InterviewQuestionEntity, Long> {
    boolean existsByIdAndInterviewId(Long id, Long interviewId);
}

