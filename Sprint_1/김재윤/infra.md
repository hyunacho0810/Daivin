# 실행/구성 요약

## Docker 실행 체계 구축
- `docker/compose.yml`, `docker/compose.dev.yml`, `docker/compose.prod.yml`, `.env.*` 추가
- 헬스체크(`healthcheck`) / 의존성(`depends_on`) / 네트워크(`networks`) / 볼륨(`volumes`) 구성 완료

## 컨테이너 이미지
- `backend/Dockerfile` 멀티스테이지 빌드
- `dos2unix`로 Windows CRLF 개행 이슈 해결

## Spring 프로필
- 공통: `application.yml`
- 환경별: `application-dev.yml`, `application-prod.yml`
- 테스트 전용: `src/test/resources/application-test.yml`

## 보안(Security)
- `com.daivin.config.SecurityConfig`로 단일화
- `dev`/`prod`에서만 보안 필터 활성
- 테스트/통합테스트는 `permitAll` 구성

## 데이터베이스
- Flyway: `V1__init.sql` 도입
- JPA: `spring.jpa.hibernate.ddl-auto=validate`로 통일

## 테스트
- **단위(Unit)**: DB/Flyway 자동설정 제외 → 컨텍스트만 로드 가능
- **통합(Integration)**:
  - `integrationTest` 소스셋/태스크 분리
  - `BaseIntegrationTest`(정적 MySQL/Redis) 기반
  - `HealthIntegrationTest` 예시 포함
  - 리소스 충돌 해결 및 전용 프로필 `integration` 사용

## 빌드
- Foojay Toolchain Resolver 적용
- `integrationTest` classpath 및 리소스 `duplicates` 전략 적용

## 문서(README)
- 개발/운영 실행 방법
- 테스트 전략
- OAuth 설정
- Flyway 운영 가이드
- 트러블슈팅 항목 명시
