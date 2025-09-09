from celery import Celery
from celery.signals import after_setup_logger
import logging
import os
from dotenv import load_dotenv

# .env 파일 로드
load_dotenv()

REDIS_URL = os.getenv("CELERY_BROKER_URL")

# Celery 앱 인스턴스 생성
celery_app = Celery(
    'ai',
    broker=REDIS_URL,
    backend=REDIS_URL,
    include=['app.celery.analyze_task']
)

# Celery 앱 설정
celery_app.conf.update(
    task_track_started=True,
    worker_pool='solo',
    worker_hijack_root_logger=False,  # 이 설정은 여전히 중요합니다.
    worker_redirect_stdouts=False,
    task_reject_on_worker_lost=True,
)


@after_setup_logger.connect
def setup_loggers(logger, *args, **kwargs):
    """
    Celery 워커의 로거가 설정된 후 호출되어 커스텀 로깅 설정을 적용합니다.
    `logger` 인자는 Celery가 설정한 '루트 로거'입니다.
    """
    # 1. .env 파일에서 우리 앱이 사용할 로그 레벨을 가져옵니다 (DEBUG).
    log_level_str = os.getenv("LOG_LEVEL", "INFO").upper()
    log_level = getattr(logging, log_level_str, logging.INFO)

    # 2. 사용할 포매터를 정의합니다.
    formatter = logging.Formatter('%(asctime)s [%(levelname)s] [%(name)s] (%(filename)s:%(lineno)d) - %(message)s')
    
    # 3. 새로운 핸들러를 생성하고 포매터를 적용합니다.
    #    Celery가 기본으로 추가한 핸들러를 사용하지 않고 우리만의 핸들러를 추가합니다.
    console_handler = logging.StreamHandler()
    console_handler.setFormatter(formatter)
    console_handler.setLevel(log_level) # 핸들러 레벨을 DEBUG로 설정

    # 4. 루트 로거를 우리 방식대로 재설정합니다.
    #    - 기존 핸들러를 모두 제거하여 로그 중복 출력을 방지합니다.
    #    - 우리 핸들러를 추가합니다.
    #    - 루트 로거의 레벨을 DEBUG로 설정하여 앱 로그가 보이도록 합니다.
    logger.handlers = []
    logger.addHandler(console_handler)
    logger.setLevel(log_level)

    # 5. 요구사항 반영: 시끄러운 Celery 내부 로거들은 INFO 레벨로 강제 조정합니다.
    logging.getLogger('celery.worker').setLevel(logging.INFO)
    logging.getLogger('celery.bootsteps').setLevel(logging.INFO)