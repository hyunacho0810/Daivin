package com.daivin.user.presentation.dto;

public record UserMeResponse(
    boolean authenticated,
    Long id,
    String email,
    String name,
    String picture
) {}


