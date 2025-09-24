package com.daivin.user.presentation.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateNameRequest(
        @NotBlank(message = "name must not be blank")
        @Size(max = 255, message = "name length must be <= 255")
        String name
) {}
