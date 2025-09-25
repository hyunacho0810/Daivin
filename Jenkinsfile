pipeline {
  agent any

  environment {
    // Git
    GIT_CREDENTIALS_ID = 'git-ssh-or-token'

    // AWS
    AWS_FRONT_ACCESS_KEY_ID     = credentials('aws_access_key_id')
    AWS_FRONT_SECRET_ACCESS_KEY = credentials('aws_secret_access_key')
    AWS_DEFAULT_REGION    = 'ap-northeast-2'
    AWS_CLI_IMAGE         = 'amazon/aws-cli:latest'

    // Frontend
    S3_BUCKET = 'daivin-www-prod'
    CLOUDFRONT_DISTRIBUTION_ID = 'E1QHRQGC0MT0UT'
    VITE_API_BASE_URL = 'https://api.daivin.shop'
    VITE_WS_URL = 'wss://api.daivin.shop'

    // Backend
    BACKEND_ENV_FILE = '/opt/app/secrets/backend.env.prod'

    TESTCONTAINERS_HOST_OVERRIDE = 'host.docker.internal'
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

    stage('Detect Changes') {
      steps {
        script {
          // 1) 비교 기준 커밋
          def prev = sh(script: 'echo "${GIT_PREVIOUS_SUCCESSFUL_COMMIT}"', returnStdout: true).trim()
          if (!prev) {
            prev = sh(script: 'git rev-list --max-parents=0 HEAD', returnStdout: true).trim()
          }

          // 2) 변경 파일 수집 (라인 연속 \ 제거, 삼중 작은따옴표로 보간 차단)
          withEnv(["PREV_COMMIT=${prev}"]) {
            sh(script: '''#!/bin/bash -e
    git diff --name-only "$PREV_COMMIT" HEAD | grep -Ev '^(Sprint_1/|\\.vscode/)' | grep -Ev '\\.md$' > .changed_files || true
    ''')
          }

          // 3) Jenkinsfile 변경 여부  (그대로 OK, 작은따옴표 유지)
          def jfChanged = sh(script: '''grep -qE '^Jenkinsfile$' .changed_files && echo true || echo false''', returnStdout: true).trim()

          // 4) 프론트 변경: 'frontend/'로 시작만 하면 OK (락파일/설정은 그대로 포함)
          def frontChanged = sh(
            script: '''grep -qE '^(frontend/|frontend/\\.env.*|frontend/package\\.json|frontend/(yarn|pnpm)-lock\\.yaml)' .changed_files && echo true || echo false''',
            returnStdout: true
          ).trim()

          // 5) 백엔드 변경: backend/, ai/, docker/ 하위 전부 + 루트 compose/Dockerfile
          def backChanged = sh(
            script: '''grep -qE '^(backend/|ai/|docker/|compose.*\\.ya?ml|Dockerfile)' .changed_files && echo true || echo false''',
            returnStdout: true
          ).trim()


          // 6) Jenkinsfile 바뀌면 둘 다 배포(보수적)
          if (jfChanged == 'true') {
            frontChanged = 'true'
            backChanged  = 'true'
          }

          env.FRONT_CHANGED = frontChanged
          env.BACK_CHANGED  = backChanged
        }
      }
    }


    stage('Check Docker (host)') {
      when { anyOf { environment name: 'BACK_CHANGED', value: 'true'; environment name: 'FRONT_CHANGED', value: 'true' } }
      steps {
        sh 'docker version'
        sh 'docker compose version || docker-compose version || true'
      }
    }

    // ===== 백엔드만 변경 시 수행 =====
    stage('Backend: Build & Test') {
      when { environment name: 'BACK_CHANGED', value: 'true' }
      steps {
        dir('backend') {
          sh 'chmod +x ./gradlew || true'
          sh './gradlew --no-daemon clean check -i --stacktrace'
        }
      }
    }

    stage('Backend: Docker Build') {
      when { environment name: 'BACK_CHANGED', value: 'true' }
      steps {
        script { env.TAG = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim() }
        dir('backend') {
          sh 'docker build -t daivin/backend:${TAG} -t daivin/backend:latest -f Dockerfile .'
        }
      }
    }

    stage('Backend: Deploy (compose up)') {
      when { environment name: 'BACK_CHANGED', value: 'true' }
      steps {
        dir('docker') {
          sh '''
            set -e
            export IMAGE_TAG=${TAG}
            (docker compose -f compose.yml -f compose.prod.yml --env-file ${BACKEND_ENV_FILE} up -d --build) || \
            (docker-compose -f compose.yml -f compose.prod.yml --env-file ${BACKEND_ENV_FILE} up -d --build)
          '''
        }
      }
    }

        // ===== 프론트만 변경 시 수행 =====
    stage('Frontend: Build (node:20)') {
      when { environment name: 'FRONT_CHANGED', value: 'true' }
      steps {
        sh """
          docker run --rm \
            --volumes-from jenkins \
            -w "${WORKSPACE}/frontend" \
            -e VITE_API_BASE_URL="${VITE_API_BASE_URL}" \
            -e VITE_WS_URL="${VITE_WS_URL}" \
            node:20 bash -lc '
              set -e
              test -f package.json || { echo "package.json not found in \${PWD}"; exit 2; }

              corepack enable || true

              if [ -f pnpm-lock.yaml ]; then
                corepack prepare pnpm@latest --activate || true
                pnpm install --frozen-lockfile || pnpm install
                pnpm build --mode production
              elif [ -f yarn.lock ]; then
                corepack prepare yarn@stable --activate || true
                yarn install --frozen-lockfile || yarn install
                yarn build --mode production
              else
                if [ -f package-lock.json ] || [ -f npm-shrinkwrap.json ]; then
                  npm ci
                else
                  npm install
                fi
                npm run build -- --mode production
              fi

              test -d dist || { echo "dist not generated"; exit 3; }
            '
        """
      }
    }


    stage('Frontend: Upload & Invalidate (aws cli)') {
      when { environment name: 'FRONT_CHANGED', value: 'true' }
      steps {
        sh '''#!/bin/sh
    set -e
    [ -d "${WORKSPACE}/frontend/dist" ] || { echo "dist folder missing: ${WORKSPACE}/frontend/dist"; exit 4; }

    IMG="amazon/aws-cli:latest"

    # 1) 누가 실행되는지 확인
    docker run --rm --volumes-from jenkins \
      -e AWS_ACCESS_KEY_ID="${AWS_FRONT_ACCESS_KEY_ID}" \
      -e AWS_SECRET_ACCESS_KEY="${AWS_FRONT_SECRET_ACCESS_KEY}" \
      -e AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION}" \
      "${IMG}" sts get-caller-identity

    # 2) S3 업로드
    docker run --rm --volumes-from jenkins -w "${WORKSPACE}" \
      -e AWS_ACCESS_KEY_ID="${AWS_FRONT_ACCESS_KEY_ID}" \
      -e AWS_SECRET_ACCESS_KEY="${AWS_FRONT_SECRET_ACCESS_KEY}" \
      -e AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION}" \
      "${IMG}" s3 sync ./frontend/dist "s3://${S3_BUCKET}/" --delete

    # 3) CloudFront 무효화
    docker run --rm \
      -e AWS_ACCESS_KEY_ID="${AWS_FRONT_ACCESS_KEY_ID}" \
      -e AWS_SECRET_ACCESS_KEY="${AWS_FRONT_SECRET_ACCESS_KEY}" \
      -e AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION}" \
      "${IMG}" cloudfront create-invalidation \
      --distribution-id "${CLOUDFRONT_DISTRIBUTION_ID}" --paths '/*'
    '''
      }
    }

    // 변경 없음
    stage('No Changes') {
      when {
        allOf {
          environment name: 'FRONT_CHANGED', value: 'false'
          environment name: 'BACK_CHANGED',  value: 'false'
        }
      }
      steps { echo 'No changes detected. Skipping deploy.' }
    }
  }

  post {
    success {
      echo "✅ Deploy OK (TAG=${env.TAG ?: 'no-backend-deploy'})"
      echo "FRONT_CHANGED=${env.FRONT_CHANGED}, BACK_CHANGED=${env.BACK_CHANGED}"
    }
    failure { echo "❌ Deploy failed" }
  }
}
