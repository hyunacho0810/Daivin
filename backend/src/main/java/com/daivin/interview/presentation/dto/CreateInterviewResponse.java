package com.daivin.interview.presentation.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record CreateInterviewResponse(
        String sid,
        Long id,
        String title,
        @JsonProperty("session_id") String sessionToken,
        @JsonProperty("ws_url") String wsUrl
) {}


