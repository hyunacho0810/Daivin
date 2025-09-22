package com.daivin.shared.cdn;

import com.amazonaws.services.cloudfront.CloudFrontUrlSigner;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;

@Component
public class CloudFrontUrlSignerService {

    private final String domain;
    private final String keyPairId;
    private final PrivateKey privateKey;

    public CloudFrontUrlSignerService(
            @Value("${cloudfront.distribution-domain:}") String domain,
            @Value("${cloudfront.key-pair-id:}") String keyPairId,
            @Value("${cloudfront.private-key-base64:}") String privateKeyBase64
    ) {
        this.domain = domain;
        this.keyPairId = keyPairId;
        this.privateKey = parsePrivateKeyFromBase64(privateKeyBase64);
    }

    public String sign(String objectKey, Duration ttl) {
        if (domain == null || domain.isBlank() || keyPairId == null || keyPairId.isBlank() || privateKey == null) {
            return null;
        }
        String resourceUrl = String.format("https://%s/%s", domain, normalizeKey(objectKey));
        Date expires = Date.from(Instant.now().plus(ttl));
        return CloudFrontUrlSigner.getSignedURLWithCannedPolicy(resourceUrl, keyPairId, privateKey, expires);
    }

    private static String normalizeKey(String key) {
        if (key == null) return null;
        if (key.startsWith("/")) return key.substring(1);
        return key;
    }

    private static PrivateKey parsePrivateKeyFromBase64(String base64) {
        if (base64 == null || base64.isBlank()) return null;
        try {
            byte[] decoded = Base64.getDecoder().decode(base64);
            String maybePem = new String(decoded, StandardCharsets.UTF_8);
            byte[] pkcs8;
            if (maybePem.contains("BEGIN") && maybePem.contains("PRIVATE KEY")) {
                String sanitized = maybePem
                        .replace("-----BEGIN PRIVATE KEY-----", "")
                        .replace("-----END PRIVATE KEY-----", "")
                        .replaceAll("\r", "")
                        .replaceAll("\n", "")
                        .trim();
                pkcs8 = Base64.getDecoder().decode(sanitized);
            } else {
                pkcs8 = decoded;
            }
            PKCS8EncodedKeySpec keySpec = new PKCS8EncodedKeySpec(pkcs8);
            return KeyFactory.getInstance("RSA").generatePrivate(keySpec);
        } catch (Exception e) {
            return null;
        }
    }
}
