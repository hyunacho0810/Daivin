package com.daivin.file.infrastructure.storage;

import com.daivin.file.domain.port.ObjectStoragePort;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.nio.file.Path;

public class S3ObjectStorageAdapter implements ObjectStoragePort {

    private final S3Client s3Client;

    public S3ObjectStorageAdapter(S3Client s3Client) {
        this.s3Client = s3Client;
    }

    @Override
    public void putObject(String bucket, String key, Path localFilePath, String contentType, long contentLength) {
        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType(contentType)
                .contentLength(contentLength)
                .build();

        s3Client.putObject(request, RequestBody.fromFile(localFilePath));
    }
}


