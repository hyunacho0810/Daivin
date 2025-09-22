package com.daivin.file.domain.port;

import java.nio.file.Path;

public interface ObjectStoragePort {

    void putObject(String bucket, String key, Path localFilePath, String contentType, long contentLength);

}


