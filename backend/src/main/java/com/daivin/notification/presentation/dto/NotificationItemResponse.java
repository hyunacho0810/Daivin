// com/daivin/notification/presentation/dto/NotificationItemResponse.java
package com.daivin.notification.presentation.dto;

import java.time.LocalDateTime;

public record NotificationItemResponse(
        Long id,
        String eventType,
        Long interviewId,
        String interviewTitle,
        String status,
        LocalDateTime notifiedAt
) {}
