pipeline {
  agent any

  environment {
    // Git
    GIT_CREDENTIALS_ID = 'git-ssh-or-token'

    // AWS
    AWS_ACCESS_KEY_ID     = credentials('aws_access_key_id')
    AWS_SECRET_ACCESS_KEY = credentials('aws_secret_access_key')
    AWS_DEFAULT_REGION    = 'ap-northeast-2'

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
            --volumes-from jenkins \\
            -w "${WORKSPACE}/frontend" \\
            -e VITE_API_BASE_URL="${VITE_API_BASE_URL}" \\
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

    # 공통 옵션 (컨테이너에 Jenkins env 넘김)
    CMN_OPTS="--rm --volumes-from jenkins \
      -e AWS_ACCESS_KEY_ID -e AWS_SECRET_ACCESS_KEY -e AWS_DEFAULT_REGION \
      -e S3_BUCKET=${S3_BUCKET} \
      -e CLOUDFRONT_DISTRIBUTION_ID=${CLOUDFRONT_DISTRIBUTION_ID}"

    # 실행 커맨드 (컨테이너 내부 쉘에서 S3_BUCKET/CF ID를 확장)
    CMD="aws s3 sync '${WORKSPACE}/frontend/dist' s3://$S3_BUCKET/ --delete && \
        aws cloudfront create-invalidation --distribution-id $CLOUDFRONT_DISTRIBUTION_ID --paths '/*'"

    # 1차: DockerHub
    docker run $CMN_OPTS amazon/aws-cli:latest sh -lc "$CMD" || \
    # 2차: Public ECR 미러
    docker run $CMN_OPTS public.ecr.aws/aws-cli/aws-cli:2 sh -lc "$CMD"
    '''
      }
    }
  }

  post {
    success { echo "✅ Deploy OK (TAG=${env.TAG})" }
    failure { echo "❌ Deploy failed" }
  }
}
