package com.daivin.file.infrastructure.persistence.entity;

// infrastructure/persistence/entity/QuestionRecordingEntity.java

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "question_recordings",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_recordings_key", columnNames = {"file_key"})
        },
        indexes = {
                @Index(name = "idx_recordings_thumb", columnList = "thumbnail_key")
        })
@Getter @Setter @NoArgsConstructor
public class QuestionRecordingEntity {

    public QuestionRecordingEntity(Long interviewQuestionId) {
        this.interviewQuestionId = interviewQuestionId;
    }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name="interview_question_id", nullable=false)
    private Long interviewQuestionId;

    // 동영상 (nullable)
    @Column(name="file_key")
    private String fileKey;

    @Column(name="file_size")
    private Long fileSize;

    @Column(name="content_type")
    private String contentType;

    @Column(name="duration_ms")
    private Long durationMs;

    // 사진 (nullable)
    @Column(name="thumbnail_key")
    private String thumbnailKey;

    @Column(name="poster_time_ms")
    private Long posterTimeMs;

    @Column(name = "created_at", insertable = false, updatable = false, nullable = false)
    private java.sql.Timestamp createdAt;
}

