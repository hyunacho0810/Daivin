package com.daivin.file.domain.port;

import java.nio.file.Path;

public interface ThumbnailExtractorPort {

    /**
     * Extract the first frame of the given video into a temporary jpeg file and return its path.
     */
    Path extractFirstFrameToTemp(Path videoFile);
}


