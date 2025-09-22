package com.daivin.interview.application.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record FastApiGenerateResponse(
        @JsonProperty("session_id") String sessionToken,
        @JsonProperty("ws_url") String wsUrl
) {}


