package com.daivin.interview.presentation.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record SeedReadyResponse(
        @JsonProperty("seed_ready") boolean seedReady,
        @JsonProperty("seed_count") int seedCount
) {}


