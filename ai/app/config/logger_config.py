# 표준 라이브러리
import logging
import os

# 서드파티 라이브러리
from dotenv import load_dotenv

# .env 파일에서 환경 변수 로드
load_dotenv()

# --- 로거 설정 --- #

# 1. 루트 로거 가져오기
logger = logging.getLogger()

# 2. 로그 레벨 설정
# .env 파일에서 LOG_LEVEL 값을 가져와 대문자로 변환 (기본값: INFO)
log_level_str = os.getenv("LOG_LEVEL", "INFO").upper()
log_level = getattr(logging, log_level_str, logging.INFO)
logger.setLevel(log_level)

# 3. 로그 포매터 정의
formatter = logging.Formatter('%(asctime)s [%(levelname)s] [%(name)s] (%(filename)s:%(lineno)d) - %(message)s')

# 4. 콘솔 핸들러 생성 및 설정
console_handler = logging.StreamHandler()
console_handler.setFormatter(formatter)
console_handler.setLevel(log_level) # 핸들러의 레벨도 로거와 동일하게 설정

# 5. 기존 핸들러 제거
# 로그가 중복으로 출력되는 것을 방지하기 위해, 루트 로거에 연결된 모든 기존 핸들러를 제거
for handler in logger.handlers[:]:
    logger.removeHandler(handler)

# 6. 새로운 핸들러 추가
# 직접 설정한 콘솔 핸들러를 루트 로거에 추가
logger.addHandler(console_handler)

# --- Celery 로거 상세 설정 --- #
# Celery 관련 로거들의 레벨을 명시적으로 설정하여, 
# 애플리케이션의 로그 레벨(예: DEBUG)에 맞춰 상세한 로그를 확인할 수 있도록 함

# Celery의 메인 로거
logging.getLogger('celery').setLevel(log_level)
logging.getLogger('celery').propagate = True # 루트 로거로 로그 전파

# Celery 워커 로거
# worker와 bootsteps는 너무 많은 로그를 생성하므로 INFO로 유지
logging.getLogger('celery.worker').setLevel(logging.INFO)
logging.getLogger('celery.worker').propagate = True

# Celery 부트스텝 로거
logging.getLogger('celery.bootsteps').setLevel(logging.INFO)
logging.getLogger('celery.bootsteps').propagate = True

# Celery 태스크 로거
logging.getLogger('celery.task').setLevel(log_level)
logging.getLogger('celery.task').propagate = True

# Celery 풀 로거
logging.getLogger('celery.pool').setLevel(log_level)
logging.getLogger('celery.pool').propagate = True
