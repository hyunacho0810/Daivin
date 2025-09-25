package com.daivin.notification.presentation;

import com.daivin.notification.infrastructure.SseEmitterRegistry;
import com.daivin.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;

@RestController
@RequiredArgsConstructor
@RequestMapping("/sse")
public class SseController {

    private static final long TIMEOUT_MS = 60 * 60 * 1000L; // 1시간

    private final SseEmitterRegistry registry;

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@AuthenticationPrincipal UserPrincipal principal) {
        // TODO: 실제 앱의 UserPrincipal 타입 사용하고, userId 추출
        Long userId = resolveUserId(principal);

        SseEmitter emitter = new SseEmitter(TIMEOUT_MS);
        registry.save(userId, emitter);

        // 초기 바이트 전송 (프록시/브라우저가 연결 확정)
        try {
            emitter.send(SseEmitter.event().name("INIT").data("ok"));
        } catch (IOException ignore) {}

        return emitter;
    }

    private Long resolveUserId(Object principal) {
        // 실제 구현에 맞게 교체
        // 예: return ((UserPrincipal)principal).getId();
        return ((UserPrincipal)principal).getUserId();
    }
}
