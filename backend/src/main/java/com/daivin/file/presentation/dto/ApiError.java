package com.daivin.file.presentation.dto;

// presentation/dto/ApiError.java

import lombok.*;

@Getter @Setter @AllArgsConstructor @NoArgsConstructor
public class ApiError {
    private String code;
    private String message;
}
