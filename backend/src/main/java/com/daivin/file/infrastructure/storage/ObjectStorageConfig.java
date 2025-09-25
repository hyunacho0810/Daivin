package com.daivin.file.infrastructure.storage;

import com.daivin.file.domain.port.ObjectStoragePort;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3ClientBuilder;

import java.net.URI;

@Configuration
public class ObjectStorageConfig {

    @Bean
    @ConditionalOnProperty(name = "storage.s3.enabled", havingValue = "true")
    public S3Client s3Client(
            @Value("${aws.region:}") String region,
            @Value("${aws.endpoint-override:}") String endpointOverride,
            @Value("${aws.access-key-id}") String accessKey,
            @Value("${aws.secret-access-key}") String secretKey
    ) {
        S3ClientBuilder builder = S3Client.builder()
                .credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create(accessKey, secretKey)));
        if (region != null && !region.isBlank()) {
            builder = builder.region(Region.of(region));
        }
        if (endpointOverride != null && !endpointOverride.isBlank()) {
            builder = builder.endpointOverride(URI.create(endpointOverride));
        }
        return builder.build();
    }

    @Bean
    @ConditionalOnProperty(name = "storage.s3.enabled", havingValue = "true")
    public ObjectStoragePort s3ObjectStoragePort(S3Client s3Client) {
        return new S3ObjectStorageAdapter(s3Client);
    }

    @Bean
    @ConditionalOnMissingBean(ObjectStoragePort.class)
    public ObjectStoragePort noopObjectStoragePort() {
        return new NoopObjectStorageAdapter();
    }
}


