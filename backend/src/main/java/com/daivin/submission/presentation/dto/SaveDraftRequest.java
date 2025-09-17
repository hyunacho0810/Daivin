// presentation/submission/dto/SaveDraftRequest.java
package com.daivin.submission.presentation.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record SaveDraftRequest(List<AnswerItem> answers) {
    public record AnswerItem(
            Long questionId,
            String text,           // 빈칸이면 null
            BigDecimal number,     // 빈칸이면 null (0은 유효값)
            LocalDate date,        // 빈칸이면 null
            String json            // 빈칸이면 null ("[]","{}"는 서버에서 null로 정규화 권장)
    ) {}
}
