package com.daivin.notification.application;

public interface NotificationGateway {
    void pushToUser(Long userId, String type, Object payload);
}
