# 표준 라이브러리
import logging
import os
from logging.handlers import RotatingFileHandler

# 서드파티 라이브러리
from dotenv import load_dotenv

# .env 파일 로드
load_dotenv()

# --- 경로 설정 시작 ---
# 현재 파일(logger_config.py)의 절대 경로
current_file_path = os.path.abspath(__file__)
# config 디렉터리 경로
config_dir = os.path.dirname(current_file_path)
# app 디렉터리 경로 (config의 부모)
app_dir = os.path.dirname(config_dir)
# 로그 디렉터리 절대 경로
LOG_DIR = os.path.join(app_dir, "logs")
# 로그 파일 절대 경로
LOG_FILE_PATH = os.path.join(LOG_DIR, "analyzer.log")
# --- 경로 설정 끝 ---

LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()

def setup_custom_logger(logger_instance: logging.Logger):
    """
    주어진 로거 인스턴스에 파일 및 콘솔 핸들러를 설정합니다.
    핸들러가 이미 설정된 경우 중복 추가를 방지합니다.
    """
    
    # 디렉터리가 없으면 생성
    if not os.path.exists(LOG_DIR):
        os.makedirs(LOG_DIR)

    # 핸들러 중복 추가 방지
    if any(isinstance(h, RotatingFileHandler) and h.baseFilename == LOG_FILE_PATH for h in logger_instance.handlers):
        return

    # 포매터 생성
    formatter = logging.Formatter(
        '%(asctime)s [%(levelname)s] [%(name)s] (%(filename)s:%(lineno)d) - %(message)s'
    )

    # 파일 핸들러 설정
    file_handler = RotatingFileHandler(
        LOG_FILE_PATH, maxBytes=10*1024*1024, backupCount=5, encoding='utf-8'
    )
    file_handler.setFormatter(formatter)
    file_handler.setLevel(logging.DEBUG) # 파일에는 DEBUG 레벨부터 기록

    # 콘솔 핸들러 설정
    console_handler = logging.StreamHandler()
    console_handler.setFormatter(formatter)
    console_handler.setLevel(LOG_LEVEL) # 콘솔에는 환경변수 또는 INFO 레벨 이상만 출력

    # 로거에 핸들러 추가
    logger_instance.addHandler(file_handler)
    logger_instance.addHandler(console_handler)
    
    # 로거의 최종 레벨 설정
    logger_instance.setLevel(logging.DEBUG)

    # Celery 관련 로거 레벨 조정 (노이즈 감소)
    logging.getLogger('celery').setLevel(logging.INFO)
    logging.getLogger('kombu').setLevel(logging.WARNING)