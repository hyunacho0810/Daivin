// presentation/submission/dto/SubmitResponse.java
package com.daivin.submission.presentation.dto;

public record SubmitResponse(
        Long submissionId,
        String status,
        String submittedAt
) {}
