package com.daivin.file.application;

// application/RecordingAppService.java

import com.daivin.file.domain.InterviewQuestionChecker;
import com.daivin.file.domain.port.MediaInfoPort;
import com.daivin.file.domain.port.QuestionRecordingRepository;
import com.daivin.file.infrastructure.persistence.entity.QuestionRecordingEntity;
import com.daivin.file.presentation.dto.RecordingDto;
import com.daivin.file.presentation.dto.UploadThumbnailResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
public class RecordingAppService {

    private final InterviewQuestionChecker checker;
    private final MediaInfoPort mediaInfo;
    private final QuestionRecordingRepository repo;

    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");

    // 동영상 업로드(메타 저장만)
    @Transactional
    public RecordingDto uploadRecording(Long interviewId, Long questionId, MultipartFile video) {
        checker.ensureQuestionBelongsToInterview(interviewId, questionId);

        if (video == null || video.isEmpty() || video.getContentType() == null || !video.getContentType().startsWith("video/")) {
            throw new IllegalArgumentException("video is required and must be video/*");
        }

        // 임시 파일 저장 → duration 추출 → 곧바로 삭제
        Path temp = mediaInfo.saveToTemp(video);
        try {
            long durationMs = mediaInfo.extractDurationMs(temp);
            long size = Files.size(temp);

            // 향후 S3 업로드 시 사용할 키 (현재는 DB에만 저장)
            String key = String.format("recordings/%d/%d.mp4", interviewId, questionId);

            // upsert by interview_question_id
            QuestionRecordingEntity rec = repo.findByInterviewQuestionId(questionId)
                    .orElseGet(() -> new QuestionRecordingEntity(questionId));

            rec.setFileKey(key);
            rec.setFileSize(size);
            rec.setContentType("video/mp4");
            rec.setDurationMs(durationMs);

            rec = repo.save(rec);

            return RecordingDto.builder()
                    .id(rec.getId())
                    .interviewId(interviewId)
                    .questionId(questionId)
                    .fileKey(rec.getFileKey())
                    .fileSize(rec.getFileSize())
                    .contentType(rec.getContentType())
                    .durationMs(rec.getDurationMs())
                    .build();

        } catch (Exception e) {
            throw new RuntimeException("failed to process video", e);
        } finally {
            mediaInfo.cleanupTemp(temp);
        }
    }

    // 사진 업로드(메타 저장만)
    @Transactional
    public UploadThumbnailResponse uploadThumbnail(Long interviewId, Long questionId,
                                                   MultipartFile image, Long posterTimeMs) {
        checker.ensureQuestionBelongsToInterview(interviewId, questionId);

        if (image == null || image.isEmpty() || image.getContentType() == null || !image.getContentType().startsWith("image/")) {
            throw new IllegalArgumentException("image is required and must be image/*");
        }

        String ext = guessExt(image.getOriginalFilename(), image.getContentType(), "jpg");
        String ts  = LocalDateTime.now().format(TS);
        String key = String.format("thumbnails/%d/%d/%s.%s", interviewId, questionId, ts, ext);

        // 이미지 실파일은 저장하지 않음(메타 추출만 필요하면 아래 주석 활용)
        // long size = image.getSize();  // 필요시 DB에 저장 확장 고려

        QuestionRecordingEntity rec = repo.findByInterviewQuestionId(questionId)
                .orElseGet(() -> new QuestionRecordingEntity(questionId));

        rec.setThumbnailKey(key);
        rec.setPosterTimeMs(posterTimeMs);
        rec = repo.save(rec);

        return UploadThumbnailResponse.builder()
                .id(rec.getId())
                .interviewId(interviewId)
                .questionId(questionId)
                .thumbnailKey(rec.getThumbnailKey())
                .posterTimeMs(rec.getPosterTimeMs())
                .build();
    }

    private String guessExt(String original, String contentType, String fallback) {
        if (original != null && original.contains(".")) {
            return original.substring(original.lastIndexOf('.') + 1);
        }
        if (contentType != null && contentType.contains("/")) {
            return contentType.substring(contentType.indexOf('/') + 1);
        }
        return fallback;
    }
}

