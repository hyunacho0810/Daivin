package com.daivin.interview.presentation.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateInterviewRequest(
        @NotNull @Min(1) Long companyId,
        @NotNull @Min(1) Long jobId,
        @NotNull @Min(1) Long formSubmissionId,
        @NotBlank @Size(max = 128) String title,
        Integer interviewType // 0=직무, 1=인성 (optional)
) {}


