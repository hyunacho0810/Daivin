package com.daivin.file.application;

import com.daivin.file.domain.InterviewQuestionChecker;
import com.daivin.file.domain.port.ObjectStoragePort;
import com.daivin.file.domain.port.MediaInfoPort;
import com.daivin.file.domain.port.ThumbnailExtractorPort;
import com.daivin.file.domain.port.QuestionRecordingRepository;
import com.daivin.file.infrastructure.persistence.entity.QuestionRecordingEntity;
import com.daivin.file.presentation.dto.RecordingDto;
import com.daivin.file.presentation.dto.UploadThumbnailResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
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
    private final ObjectStoragePort objectStorage;
    private final ThumbnailExtractorPort thumbnailExtractor;

    @Value("${media.bucket}")
    private String mediaBucket;

    @Value("${media.prefix.recordings:recordings}")
    private String recordingsPrefix;

    @Value("${media.prefix.thumbnails:thumbnails}")
    private String thumbnailsPrefix;

    @Value("${media.env-prefix:local}")
    private String envPrefix;

    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");

    // 동영상 업로드(메타 저장만)
    @Transactional
    public RecordingDto uploadRecording(Long interviewId, Long questionId, MultipartFile video) {
        checker.ensureQuestionBelongsToInterview(interviewId, questionId);

        String ct = (video == null) ? null : video.getContentType();
        if (video == null || video.isEmpty() || ct == null || !ct.startsWith("video/")) {
            throw new IllegalArgumentException("video is required and must be video/*");
        }

        // 임시 파일 저장 → duration 추출 → 공유 볼륨 최종 경로로 이동
        Path temp = mediaInfo.saveToTemp(video);
        Path thumbTemp = null;
        try {
            long durationMs = mediaInfo.extractDurationMs(temp);
            // 최종 저장 경로: /shared/media/{recordingsPrefix}/{interviewId}/{questionId}.mp4
            String key = String.format("%s/%s/%d/%d.mp4", envPrefix, recordingsPrefix, interviewId, questionId);
            String base = System.getenv().getOrDefault("MEDIA_SHARED_DIR", "/shared/media");
            Path finalPath = Path.of(base).resolve(String.format("%s/%d/%d.mp4", recordingsPrefix, interviewId, questionId));
            Files.createDirectories(finalPath.getParent());
            Files.move(temp, finalPath, StandardCopyOption.REPLACE_EXISTING);
            long size = Files.size(finalPath);

            // S3 업로드 (동기)
            if (mediaBucket == null || mediaBucket.isBlank()) {
                throw new IllegalStateException("media.bucket is not configured");
            }
            objectStorage.putObject(mediaBucket, key, finalPath, "video/mp4", size);

            // 썸네일 추출 → 업로드 → 로컬 썸네일 삭제
            thumbTemp = thumbnailExtractor.extractFirstFrameToTemp(finalPath);
            String thumbKey = String.format("%s/%s/%d/%d.jpg", envPrefix, thumbnailsPrefix, interviewId, questionId);
            long thumbSize = Files.size(thumbTemp);
            objectStorage.putObject(mediaBucket, thumbKey, thumbTemp, "image/jpeg", thumbSize);

            // upsert by interview_question_id
            QuestionRecordingEntity rec = repo.findByInterviewQuestionId(questionId)
                    .orElseGet(() -> new QuestionRecordingEntity(questionId));

            rec.setFileKey(key);
            rec.setFileSize(size);
            rec.setContentType("video/mp4");
            rec.setDurationMs(durationMs);
            rec.setThumbnailKey(thumbKey);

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
            if (thumbTemp != null) {
                try { Files.deleteIfExists(thumbTemp); } catch (Exception ignore) {}
            }
        }
    }

    // 사진 업로드(메타 저장만)
    @Transactional
    public UploadThumbnailResponse uploadThumbnail(Long interviewId, Long questionId,
                                                   MultipartFile image, Long posterTimeMs) {
        checker.ensureQuestionBelongsToInterview(interviewId, questionId);

        String ict = (image == null) ? null : image.getContentType();
        if (image == null || image.isEmpty() || ict == null || !ict.startsWith("image/")) {
            throw new IllegalArgumentException("image is required and must be image/*");
        }

        String ext = guessExt(image.getOriginalFilename(), image.getContentType(), "jpg");
        String ts  = LocalDateTime.now().format(TS);
        String key = String.format("%s/%s/%d/%d.%s", envPrefix, thumbnailsPrefix, interviewId, questionId, ext);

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
//                .posterTimeMs(rec.getPosterTimeMs())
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

