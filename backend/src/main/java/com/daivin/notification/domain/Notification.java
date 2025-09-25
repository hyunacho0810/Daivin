// com/daivin/notification/domain/Notification.java
package com.daivin.notification.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "notifications",
        indexes = {
                @Index(name = "idx_user_created", columnList = "user_id, notified_at")
        }
)
@Getter @Setter
public class Notification {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "event_type", nullable = false, length = 64)
    private String eventType; // 예: INTERVIEW_EVALUATION_COMPLETED

    @Column(name = "interview_id")
    private Long interviewId;

    @Column(name = "interview_title", length = 255)
    private String interviewTitle;

    @Column(name = "status", length = 32)
    private String status; // COMPLETED/FAILED 등

    @Column(name = "notified_at", nullable = false)
    private LocalDateTime notifiedAt;
}
