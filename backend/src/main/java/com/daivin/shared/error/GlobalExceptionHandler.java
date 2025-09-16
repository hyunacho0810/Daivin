// shared/error/GlobalExceptionHandler.java
package com.daivin.shared.error;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String,Object>> handle(Exception e) {
        log.error("Unhandled exception", e);  // ✅ 스택트레이스 서버 로그에 출력
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("code","INTERNAL_ERROR", "message", e.getMessage()));
    }
}
