package com.daivin.file.infrastructure.media;

import com.daivin.file.domain.port.ThumbnailExtractorPort;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

@Component
public class FfmpegThumbnailExtractorAdapter implements ThumbnailExtractorPort {

    @Value("${app.media.ffmpeg:ffmpeg}")
    private String ffmpegCmd;

    @Override
    public Path extractFirstFrameToTemp(Path videoFile) {
        try {
            Path dir = Path.of(System.getenv().getOrDefault("MEDIA_SHARED_DIR", "/shared/media"), "tmp");
            Files.createDirectories(dir);
            Path out = Files.createTempFile(dir, "thumb-", ".jpg");
            // ffmpeg -y -i input -frames:v 1 -q:v 2 out.jpg
            Process proc = new ProcessBuilder(
                    ffmpegCmd, "-y",
                    "-i", videoFile.toAbsolutePath().toString(),
                    "-frames:v", "1",
                    "-q:v", "2",
                    out.toAbsolutePath().toString()
            ).inheritIO().start();
            int code = proc.waitFor();
            if (code != 0) {
                throw new RuntimeException("ffmpeg failed with exit code " + code);
            }
            return out;
        } catch (IOException | InterruptedException e) {
            throw new RuntimeException("failed to extract thumbnail", e);
        }
    }
}


