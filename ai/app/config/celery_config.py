# 표준 라이브러리
import os

# 서드파티 라이브러리
from celery import Celery
from celery.signals import after_setup_logger
from dotenv import load_dotenv

# 내부 애플리케이션 임포트
from app.config.logger_config import setup_custom_logger


# .env 파일에서 환경 변수 로드
load_dotenv()

# Redis URL 설정
REDIS_URL = os.getenv("CELERY_BROKER_URL")

# Celery 앱 인스턴스 생성
# 'ai'는 Celery 앱의 이름입니다.
# broker와 backend는 모두 Redis를 사용하도록 설정합니다.
# include는 Celery 워커가 시작될 때 로드할 태스크 모듈을 지정합니다.
celery_app = Celery(
    'ai',
    broker=REDIS_URL,
    backend=REDIS_URL,
    include=['app.celery.analyze_task']
)

# Celery 앱 상세 설정
celery_app.conf.update(
    # 태스크가 시작되었다고 보고하도록 설정
    task_track_started=True,
    
    # 윈도우 환경에서 디버깅 및 단일 프로세스 실행을 위해 'solo' 풀 사용
    # 배포 환경에서는 아래 주석 처리
    worker_pool='solo',
    
    # Celery가 루트 로거를 하이재킹하지 않도록 설정 (커스텀 로거 사용을 위함)
    worker_hijack_root_logger=False,
    
    # 표준 출력 리디렉션을 비활성화
    worker_redirect_stdouts=False,
    
    # 워커가 예기치 않게 종료되었을 때 태스크를 거부하도록 설정
    task_reject_on_worker_lost=True,
)

# Celery 로거 설정
@after_setup_logger.connect
def setup_celery_logger(logger, **kwargs):
    """Celery 워커가 시작될 때 로거를 설정하는 함수"""
    setup_custom_logger(logger)