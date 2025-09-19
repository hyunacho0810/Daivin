package com.daivin.interview.presentation.dto;

public record NextQuestionResponse(
        Long questionId,
        Integer position,
        String text
) {}


