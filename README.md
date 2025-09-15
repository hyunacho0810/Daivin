### Daivin - Backend + Redis + MySQL (Docker Compose)

이 저장소는 Spring Boot(3.5, JDK 17), MySQL 8, Redis 7, Flyway, Google OAuth2를 사용합니다. 개발/운영을 `docker/compose.*.yml`로 분리해 손쉽게 실행할 수 있습니다.

### 사전 요구사항
- Docker Desktop 4.x 이상 (Windows는 WSL2 권장)
- 리소스 권장: Docker 메모리 4~8GB, 디스크 여유 10GB+
- 선택(로컬 빌드/테스트 시): JDK 17, 인터넷(테스트 컨테이너 이미지 다운로드)

### 디렉토리 개요
- `backend/`: Spring Boot 애플리케이션, Gradle Wrapper 포함
- `docker/`: Compose 파일과 환경변수 파일
  - `compose.yml`: 공통(backend, redis)
  - `compose.dev.yml`: 개발용(MySQL 컨테이너 포함)
  - `compose.prod.yml`: 운영용(Azure MySQL 접속)
  - `.env.example`: 공통 키 목록 예시
  - `.env.dev`: 개발 환경 변수(로컬 실행용)
  - `.env.prod`: 운영 환경 변수(배포용)

### 환경 변수 설정
1) 개발: `docker/.env.dev`
   - 기본값이 채워져 있습니다. 필요 시 포트/DB명 등을 조정하세요.
   - Google OAuth2
     - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
     - `OAUTH2_REDIRECT_URI`는 개발 기본값 `http://localhost:8080/login/oauth2/code/google`

2) 운영: `docker/.env.prod`
   - Azure MySQL 접속 정보가 필요합니다.
   - 반드시 `OAUTH2_REDIRECT_URI`를 실제 도메인으로 설정하세요.

주의: `.env*` 파일은 `.gitignore`에 의해 커밋되지 않습니다. 비밀은 외부 비밀 저장소/CI 변수에 보관하세요.

### 빠른 시작 (개발)
Docker Desktop이 실행 중이어야 합니다.

```bash
cd docker
docker compose -f compose.yml -f compose.dev.yml --env-file .env.dev up -d --build
```

확인:
```bash
docker compose ps
curl http://localhost:8080/actuator/health   # {"status":"UP"}
```

중지/정리:
```bash
cd docker
docker compose -f compose.yml -f compose.dev.yml --env-file .env.dev down -v
```

### 운영 실행 (참고)
```bash
cd docker
docker compose -f compose.yml -f compose.prod.yml --env-file .env.prod up -d --build
```
- 운영에서는 MySQL 컨테이너를 사용하지 않고 Azure MySQL에 접속합니다.
- Google 콘솔에 등록한 Redirect URI가 `.env.prod`의 `OAUTH2_REDIRECT_URI`와 일치해야 로그인 성공합니다.
  - JWT는 내부 userId를 `sub`로 사용합니다. 필요한 경우 `role` 클레임을 포함합니다.

### Spring 프로필
- 기본: `dev`
- 운영: `prod`
- 테스트: `test` (통합테스트는 Testcontainers로 MySQL/Redis 자동 기동)

### 테스트 실행
- 단위 테스트만: (빠른 피드백)
  - Windows PowerShell
  ```powershell
  cd backend; .\gradlew.bat clean test
  ```
  - macOS/Linux
  ```bash
  cd backend; ./gradlew clean test
  ```

- 통합 테스트만: (Testcontainers 사용)
  - Windows PowerShell
  ```powershell
  cd backend; .\gradlew.bat integrationTest
  ```
  - macOS/Linux
  ```bash
  cd backend; ./gradlew integrationTest
  ```

- 전체(단위 + 통합): CI/CD 권장
  - Windows PowerShell / macOS / Linux
  ```bash
  cd backend; ./gradlew --no-daemon clean check
  ```
  (Jenkins/CI에서는 위 한 줄로 모든 테스트 수행)

비고: 통합테스트는 Testcontainers가 Docker를 사용해 MySQL/Redis 이미지를 자동으로 내려받고 기동합니다. CI에서는 깨끗한 환경 보장을 위해 매번 새 컨테이너를 띄우는 구성이 일반적입니다.

### Flyway 마이그레이션
- 애플리케이션 기동 시 `classpath:db/migration` 스크립트가 `validate` 후 자동 적용됩니다.
- 개발/운영 모두 `ddl-auto=validate` 입니다. 스키마 변경은 반드시 Flyway 스크립트로 반영하세요.

### Google OAuth2 로그인
- OAuth2 로그인만 허용되도록 보안 설정되어 있습니다.
- 리다이렉트 URI 형식: `{baseUrl}/login/oauth2/code/google`
  - 개발 기본: `http://localhost:8080/login/oauth2/code/google`
  - 운영: 실제 서비스 도메인으로 교체

### 문제 해결 가이드
- 포트 충돌: 8080/3306/6379 사용 중인지 확인 후 종료하거나 `.env.dev`에서 포트를 변경하세요.
- 첫 기동 지연: Docker 이미지(특히 MySQL) 풀링과 초기화에 수 분 걸릴 수 있습니다.
- Windows 줄바꿈: Dockerfile에서 gradlew 줄바꿈 변환을 처리합니다(dos2unix). 여전히 빌드 오류 시 Git의 CRLF 설정을 확인하세요.
- OAuth 오류(400/401): Google 콘솔의 Redirect URI가 정확한지 확인하세요.
- Azure MySQL SSL: 운영은 `sslMode=REQUIRED`로 접속합니다. 방화벽/퍼블릭 접근 허용도 확인하세요.

### 유용한 명령
```bash
# 컨테이너 로그 보기
docker logs -f daivin-backend

# 컨테이너/네트워크/볼륨 상태
docker compose ps
docker volume ls | findstr daivin

# 이미지 재빌드 후 재시작
docker compose -f compose.yml -f compose.dev.yml --env-file .env.dev up -d --build
```


