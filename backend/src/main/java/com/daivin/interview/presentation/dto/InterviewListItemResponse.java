package com.daivin.interview.presentation.dto;

import java.time.LocalDateTime;

public record InterviewListItemResponse(
        Long id,
        String companyName,
        String jobName,
        Long formSubmissionId,
        int interviewType,
        String title,
        LocalDateTime createdAt,
        String firstThumbnailUrl
) {}
