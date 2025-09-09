pipeline {
  agent any

  environment {
    // Git
    GIT_CREDENTIALS_ID = 'git-ssh-or-token'

    // AWS
    AWS_ACCESS_KEY_ID     = credentials('aws_access_key_id')
    AWS_SECRET_ACCESS_KEY = credentials('aws_secret_access_key')
    AWS_DEFAULT_REGION    = 'ap-northeast-2'
    // aws-cli 이미지 태그 (원하면 고정 버전으로 교체 가능: e.g. 'amazon/aws-cli:2.17.35')
    AWS_CLI_IMAGE         = 'amazon/aws-cli:latest'

    // Frontend
    S3_BUCKET = 'daivin-www-prod'
    CLOUDFRONT_DISTRIBUTION_ID = 'E1QHRQGC0MT0UT'
    VITE_API_BASE_URL = 'https://api.daivin.shop'

    // Backend
    BACKEND_ENV_FILE = '/opt/app/secrets/backend.env.prod'
  }

  options { timestamps(); ansiColor('xterm') }

  stages {
    stage('Checkout') {
      steps {
        checkout([$class: 'GitSCM',
          branches: [[name: '*/main']],
          userRemoteConfigs: [[
            url: 'https://lab.ssafy.com/s13-ai-image-sub1/S13P21A603.git',
            credentialsId: env.GIT_CREDENTIALS_ID
          ]]
        ])
      }
    }

    stage('Check Docker (host)') {
      steps {
        sh 'docker version'
        // 일부 환경은 "docker compose"가 아닌 "docker-compose"일 수 있어 두 가지 다 체크
        sh 'docker compose version || docker-compose version || true'
      }
    }

    stage('Backend: Build & Test') {
      steps {
        dir('backend') {
          sh 'chmod +x ./gradlew || true'
          sh './gradlew clean test -x integrationTest || ./gradlew clean test'
          sh './gradlew bootJar'
        }
      }
    }

    stage('Backend: Docker Build') {
      steps {
        script { env.TAG = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim() }
        dir('backend') {
          sh 'docker build -t daivin/backend:${TAG} -t daivin/backend:latest -f Dockerfile .'
        }
      }
    }

    stage('Backend: Deploy (compose up)') {
      steps {
        dir('docker') {
          sh '''
            set -e
            export IMAGE_TAG=${TAG}
            # docker compose 우선, 없으면 docker-compose 사용
            (docker compose -f compose.yml -f compose.prod.yml --env-file ${BACKEND_ENV_FILE} up -d --build) || \
            (docker-compose -f compose.yml -f compose.prod.yml --env-file ${BACKEND_ENV_FILE} up -d --build)
          '''
        }
      }
    }

    // --- Frontend는 전용 컨테이너 사용 ---
    stage('Frontend: Build (node:20)') {
      steps {
        sh """
          docker run --rm \
            --volumes-from jenkins \
            -w "${WORKSPACE}/frontend" \
            -e VITE_API_BASE_URL="${VITE_API_BASE_URL}" \
            node:20 bash -lc '
              set -e
              test -f package.json || { echo "❌ package.json이 \${PWD}에 없습니다"; ls -la; exit 2; }

              corepack enable || true
              printf "VITE_API_BASE_URL=%s\\n" "$VITE_API_BASE_URL" > .env.ci

              if [ -f pnpm-lock.yaml ]; then
                corepack prepare pnpm@latest --activate || true
                pnpm install --frozen-lockfile || pnpm install
                pnpm build
              elif [ -f yarn.lock ]; then
                corepack prepare yarn@stable --activate || true
                yarn install --frozen-lockfile || yarn install
                yarn build
              else
                if [ -f package-lock.json ] || [ -f npm-shrinkwrap.json ]; then
                  npm ci
                else
                  npm install
                fi
                npm run build -- --mode production
              fi

              test -d dist || { echo "❌ dist가 생성되지 않았습니다"; exit 3; }
            '
        """
      }
    }

    stage('Frontend: Upload & Invalidate (aws cli)') {
      steps {
        sh '''#!/bin/sh
set -e

LOCAL_WS="${WORKSPACE}"
LOCAL_DIST="${LOCAL_WS}/frontend/dist"

# 사전 확인(호스트에서)
[ -d "${LOCAL_DIST}" ] || { echo "❌ dist 폴더가 호스트에 없습니다: ${LOCAL_DIST}"; ls -la "${LOCAL_WS}/frontend" || true; exit 4; }

# 공통 환경 변수 (STS 임시자격증명이면 AWS_SESSION_TOKEN도 추가)
AWS_ENV="-e AWS_ACCESS_KEY_ID -e AWS_SECRET_ACCESS_KEY -e AWS_DEFAULT_REGION"
[ -n "${AWS_SESSION_TOKEN}" ] && AWS_ENV="${AWS_ENV} -e AWS_SESSION_TOKEN"

# 워크스페이스를 read-only로 명시 바인드 (경로 탐색 문제 예방)
MOUNT="-v ${LOCAL_WS}:/workspace:ro"

# 사용할 aws-cli 이미지
IMG="${AWS_CLI_IMAGE:-amazon/aws-cli:latest}"

echo "ℹ️  Using AWS CLI image: ${IMG}"

# 1) S3 업로드 (dist만 참조)
docker run --rm ${MOUNT} ${AWS_ENV} \
  "${IMG}" \
  s3 sync /workspace/frontend/dist "s3://${S3_BUCKET}/" --delete

# 2) CloudFront 무효화
docker run --rm ${AWS_ENV} \
  "${IMG}" \
  cloudfront create-invalidation \
    --distribution-id "${CLOUDFRONT_DISTRIBUTION_ID}" \
    --paths '/*'
'''
      }
    }
  }

  post {
    success { echo "✅ Deploy OK (TAG=${env.TAG})" }
    failure { echo "❌ Deploy failed" }
  }
}
