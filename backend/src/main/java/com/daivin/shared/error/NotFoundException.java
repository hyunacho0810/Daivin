// shared/error/NotFoundException.java
package com.daivin.shared.error;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.NOT_FOUND) // 자동으로 404 응답
public class NotFoundException extends RuntimeException {
    public NotFoundException(String message) {
        super(message);
    }
}
