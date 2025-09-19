package com.daivin.interview.application;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.security.KeyFactory;
import java.security.NoSuchAlgorithmException;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.InvalidKeySpecException;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.Map;

@Component
public class WsJwtTokenProvider {

    private final RSAPrivateKey privateKey;
    private final RSAPublicKey publicKey;

    public WsJwtTokenProvider(
            @Value("${ws.jwt.private-key-base64:${WS_JWT_PRIVATE_KEY_BASE64:}}") String privateKeyBase64,
            @Value("${ws.jwt.public-key-base64:${WS_JWT_PUBLIC_KEY_BASE64:}}") String publicKeyBase64
    ) {
        try {
            if (privateKeyBase64 == null || privateKeyBase64.isBlank() || publicKeyBase64 == null || publicKeyBase64.isBlank()) {
                var pair = Keys.keyPairFor(SignatureAlgorithm.RS256);
                this.privateKey = (RSAPrivateKey) pair.getPrivate();
                this.publicKey = (RSAPublicKey) pair.getPublic();
            } else {
                this.privateKey = (RSAPrivateKey) loadPrivateKey(privateKeyBase64);
                this.publicKey = (RSAPublicKey) loadPublicKey(publicKeyBase64);
            }
        } catch (Exception e) {
            throw new IllegalStateException("WS JWT key initialization failed", e);
        }
    }

    public String createToken(Map<String, Object> claims, Date expiresAt) {
        Instant now = Instant.now();
        return Jwts.builder()
                .addClaims(claims)
                .setIssuedAt(Date.from(now))
                .setExpiration(expiresAt)
                .signWith(privateKey, SignatureAlgorithm.RS256)
                .compact();
    }

    public RSAPublicKey getPublicKey() {
        return publicKey;
    }

    private static PrivateKey loadPrivateKey(String base64) throws NoSuchAlgorithmException, InvalidKeySpecException {
        byte[] keyBytes = Base64.getDecoder().decode(base64);
        PKCS8EncodedKeySpec spec = new PKCS8EncodedKeySpec(keyBytes);
        KeyFactory kf = KeyFactory.getInstance("RSA");
        return kf.generatePrivate(spec);
    }

    private static PublicKey loadPublicKey(String base64) throws NoSuchAlgorithmException, InvalidKeySpecException {
        byte[] keyBytes = Base64.getDecoder().decode(base64);
        X509EncodedKeySpec spec = new X509EncodedKeySpec(keyBytes);
        KeyFactory kf = KeyFactory.getInstance("RSA");
        return kf.generatePublic(spec);
    }
}


