package com.daivin.interview.presentation.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record GetInterviewMetaResponse(
        String sid,
        String title,
        @JsonProperty("seed_ready") boolean seedReady,
        @JsonProperty("seed_count") int seedCount,
        String status
) {}


