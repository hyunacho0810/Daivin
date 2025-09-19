package com.daivin.interview.presentation.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record CreateInterviewResponse(
        String sid,
        Long id,
        String status,
        @JsonProperty("seed_ready") boolean seedReady
) {}


