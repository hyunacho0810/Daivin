// com/daivin/notification/presentation/dto/ListNotificationsResponse.java
package com.daivin.notification.presentation.dto;

import java.util.List;
import java.util.Map;

public record ListNotificationsResponse(
        List<NotificationItemResponse> items,
        Map<String, Object> pageInfo
) {}
