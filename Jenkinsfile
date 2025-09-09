pipeline {
  agent any
  environment {
    GIT_CREDENTIALS_ID = 'git-ssh-or-token'

    AWS_ACCESS_KEY_ID     = credentials('aws_access_key_id')
    AWS_SECRET_ACCESS_KEY = credentials('aws_secret_access_key')
    AWS_DEFAULT_REGION    = 'ap-northeast-2'

    S3_BUCKET = 'daivin-www-prod'
    CLOUDFRONT_DISTRIBUTION_ID = 'E1QHRQGC0MT0UT'
    VITE_API_BASE_URL = 'https://api.daivin.shop'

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

    stage('Check Docker') {
      steps {
        sh 'docker version'
        sh 'docker compose version || true'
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
            docker compose -f compose.yml -f compose.prod.yml \
              --env-file ${BACKEND_ENV_FILE} up -d --build
          '''
        }
      }
    }

    stage('Frontend: Build') {
      steps {
        dir('frontend') {
          sh '''
            node -v || (curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt-get install -y nodejs)
            which aws || (sudo apt-get update -y && sudo apt-get install -y unzip && \
              curl -sSL https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip -o awscliv2.zip && unzip -o awscliv2.zip && sudo ./aws/install)

            cat > .env.ci <<EOF
VITE_API_BASE_URL=${VITE_API_BASE_URL}
EOF

            npm ci
            npm run build -- --mode production
          '''
        }
      }
    }

    stage('Frontend: Upload & Invalidate') {
      steps {
        dir('frontend') {
          sh '''
            aws s3 sync dist/ s3://${S3_BUCKET}/ --delete
            aws cloudfront create-invalidation --distribution-id ${CLOUDFRONT_DISTRIBUTION_ID} --paths "/*"
          '''
        }
      }
    }
  }

  post {
    success { echo "✅ Deploy OK (TAG=${env.TAG})" }
    failure { echo "❌ Deploy failed" }
  }
}
