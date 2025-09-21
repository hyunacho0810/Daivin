package com.daivin.file.infrastructure.persistence.entity;

// infrastructure/persistence/entity/InterviewQuestionEntity.java

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "interview_questions")
@Getter @Setter
public class InterviewQuestionEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name="interview_id")
    private Long interviewId;

    @Column(name="position")
    private Integer position;
}

