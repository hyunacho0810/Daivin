// presentation/submission/dto/SaveDraftResponse.java
package com.daivin.submission.presentation.dto;

import java.util.List;

public record SaveDraftResponse(
        Long submissionId,
        List<ResultItem> results
) {
    public record ResultItem(Long questionId, boolean isBlank) {}
}
