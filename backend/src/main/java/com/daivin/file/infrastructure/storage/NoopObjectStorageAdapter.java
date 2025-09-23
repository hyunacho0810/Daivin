package com.daivin.file.infrastructure.storage;

import com.daivin.file.domain.port.ObjectStoragePort;

import java.nio.file.Path;

public class NoopObjectStorageAdapter implements ObjectStoragePort {
    @Override
    public void putObject(String bucket, String key, Path localFilePath, String contentType, long contentLength) {
        // no-op (useful for tests/local when S3 disabled)
    }
}


