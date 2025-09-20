package com.daivin.file.presentation.dto;

// presentation/dto/RecordingDto.java

import lombok.*;

@Getter @Setter @Builder
@AllArgsConstructor @NoArgsConstructor
public class RecordingDto {
    private Long id;
    private Long interviewId;
    private Long questionId;
    private String fileKey;     // 향후 S3 Key (현재는 저장만)
    private Long fileSize;
    private String contentType;
    private Long durationMs;
}

