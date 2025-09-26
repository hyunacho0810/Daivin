package com.daivin.user.presentation.dto;

public record UserStatisticsResponse(
    long submissionCount,
    long interviewCount,
    double averageScore
) {}
