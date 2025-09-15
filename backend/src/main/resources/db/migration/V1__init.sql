-- 예시 초기 스키마 (필요 시 수정)
CREATE TABLE IF NOT EXISTS users (
    id           BIGINT PRIMARY KEY AUTO_INCREMENT,
    provider     VARCHAR(20)  NOT NULL,
    provider_id  VARCHAR(255) NOT NULL,
    email        VARCHAR(255) NOT NULL,
    name         VARCHAR(255),
    picture_url  VARCHAR(512),
    role         VARCHAR(20)  NOT NULL DEFAULT 'USER',
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_provider_provider_id (provider, provider_id),
    UNIQUE KEY uk_email (email)
);


