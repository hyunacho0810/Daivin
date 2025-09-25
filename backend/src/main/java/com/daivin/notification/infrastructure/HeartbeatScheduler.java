package com.daivin.notification.infrastructure;

import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class HeartbeatScheduler {

    private final SseEmitterRegistry registry;

    // 25초마다 heartbeat 전송(코멘트 기반: 클라이언트 이벤트리스너 불필요)
    @Scheduled(fixedRateString = "25000")
    public void sendHeartbeats() {
        registry.forEachEmitter((userId, emitter) -> {
            try {
                // 이 코멘트는 실제 이벤트로 처리되지 않음(브라우저는 조용히 연결만 유지)
                emitter.send(SseEmitter.event().comment("keepalive"));
            } catch (IOException e) {
                emitter.completeWithError(e);
            }
        });
    }
}
