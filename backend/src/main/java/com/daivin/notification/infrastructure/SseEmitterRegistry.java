package com.daivin.notification.infrastructure;

import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.BiConsumer;

@Component
public class SseEmitterRegistry {

    private final Map<Long, SseEmitter> map = new ConcurrentHashMap<>();

    public void save(Long userId, SseEmitter emitter) {
        map.put(userId, emitter);

        // 연결 종료/타임아웃/에러 시 정리(메모리 누수 방지)
        emitter.onCompletion(() -> map.remove(userId));
        emitter.onTimeout(() -> map.remove(userId));
        emitter.onError(e -> map.remove(userId));
    }

    public Optional<SseEmitter> get(Long userId) {
        return Optional.ofNullable(map.get(userId));
    }

    public void forEachEmitter(BiConsumer<Long, SseEmitter> action) {
        map.forEach(action);
    }
}
