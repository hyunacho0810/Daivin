package com.daivin.file.presentation.dto;

// presentation/dto/UploadThumbnailResponse.java

import lombok.*;

@Getter @Setter @Builder
@AllArgsConstructor @NoArgsConstructor
public class UploadThumbnailResponse {
    private Long id;
    private Long interviewId;
    private Long questionId;
    private String thumbnailKey; // 향후 S3 Key (현재는 저장만)
//    private Long posterTimeMs;
}

