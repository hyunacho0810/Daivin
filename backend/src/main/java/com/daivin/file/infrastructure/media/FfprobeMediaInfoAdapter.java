package com.daivin.file.infrastructure.media;

// infrastructure/media/FfprobeMediaInfoAdapter.java

import com.daivin.file.domain.port.MediaInfoPort;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;

@Component
public class FfprobeMediaInfoAdapter implements MediaInfoPort {

    @Value("${app.media.ffprobe:ffprobe}")
    private String ffprobeCmd;

    @Override
    public Path saveToTemp(MultipartFile video) {
        try {
            // 공유 볼륨 내 임시 폴더에 저장 (/shared/media/tmp)
            Path dir = Path.of(System.getenv().getOrDefault("MEDIA_SHARED_DIR", "/shared/media"), "tmp");
            Files.createDirectories(dir);
            Path temp = Files.createTempFile(dir, "upload-", ".mp4");
            video.transferTo(temp.toFile());
            return temp;
        } catch (IOException e) {
            throw new RuntimeException("failed to store temp file", e);
        }
    }

    @Override
    public long extractDurationMs(Path localFile) {
        try {
            Process proc = new ProcessBuilder(
                    ffprobeCmd, "-v", "error",
                    "-show_entries", "format=duration",
                    "-of", "default=noprint_wrappers=1:nokey=1",
                    localFile.toAbsolutePath().toString()
            ).redirectErrorStream(true).start();

            String out = new String(proc.getInputStream().readAllBytes(), StandardCharsets.UTF_8).trim();
            int code = proc.waitFor();
            if (code != 0 || out.isBlank()) return 0L;

            return Math.round(Double.parseDouble(out) * 1000);
        } catch (Exception e) {
            return 0L;
        }
    }

    @Override
    public void cleanupTemp(Path localFile) {
        try { Files.deleteIfExists(localFile); } catch (IOException ignore) {}
    }
}

