package com.daivin.file.presentation;

// presentation/RecordingController.java

import com.daivin.file.application.RecordingAppService;
import com.daivin.file.presentation.dto.ApiError;
import com.daivin.file.presentation.dto.RecordingDto;
import com.daivin.file.presentation.dto.UploadThumbnailResponse;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
@RequestMapping("/v1/interviews/{interviewId}")
public class RecordingController {

    private final RecordingAppService app;

    @PostMapping(value="/questions/{questionId}/recording", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public RecordingDto uploadRecording(
            @PathVariable Long interviewId,
            @PathVariable Long questionId,
            @RequestPart("video") @NotNull MultipartFile video
    ) {
        return app.uploadRecording(interviewId, questionId, video);
    }

    @PostMapping(value="/questions/{questionId}/thumbnail", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public UploadThumbnailResponse uploadThumbnail(
            @PathVariable Long interviewId,
            @PathVariable Long questionId,
            @RequestPart("image") @NotNull MultipartFile image,
            @RequestPart(value="posterTimeMs", required=false) Long posterTimeMs
    ) {
        return app.uploadThumbnail(interviewId, questionId, image, posterTimeMs);
    }

    @ExceptionHandler({ IllegalArgumentException.class })
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiError handleBadRequest(Exception e) {
        return new ApiError("BAD_REQUEST", e.getMessage());
    }
}

