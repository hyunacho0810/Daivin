package com.daivin.notification.infrastructure;

import com.daivin.notification.application.NotificationGateway;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class SseNotificationGateway implements NotificationGateway {

    private final SseEmitterRegistry registry;

    @Override
    public void pushToUser(Long userId, String type, Object payload) {
        registry.get(userId).ifPresent(em -> {
            try {
                // 필요하면 .id(UUID.randomUUID().toString())도 추가 가능
                em.send(SseEmitter.event().name(type).data(payload));
            } catch (IOException e) {
                em.completeWithError(e);
            }
        });
    }
}
