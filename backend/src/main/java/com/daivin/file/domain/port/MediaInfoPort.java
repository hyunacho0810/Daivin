package com.daivin.file.domain.port;

import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;

public interface MediaInfoPort {
    Path saveToTemp(MultipartFile video);
    long extractDurationMs(Path localFile);
    void cleanupTemp(Path localFile);
}
