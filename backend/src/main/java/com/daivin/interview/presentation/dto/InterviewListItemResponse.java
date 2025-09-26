package com.daivin.interview.presentation.dto;

import com.daivin.interview.domain.InterviewStatus;
import java.time.LocalDateTime;

public record InterviewListItemResponse(
        Long id,
        String companyName,
        String jobName,
        Long formSubmissionId,
        int interviewType,
        InterviewStatus status,
        String title,
        LocalDateTime createdAt,
        String firstThumbnailUrl,
        Integer overallScore
) {}
