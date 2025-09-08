import time
from datetime import datetime
from celery import Celery

# 1. Celery 설정
#    - broker: 작업 큐(대기 줄)로 사용할 Redis 주소
#    - backend: 결과 저장은 하지 않을 것이므로 무시하도록 설정
celery_app = Celery(
    'tasks',
    broker='redis://localhost:6379/0',
    backend='rpc://' # 결과를 저장하지 않고 RPC 방식으로 통신
)

# 2. Celery 작업(Task) 정의
@celery_app.task
def write_log_task(message: str):
    """
    10초 동안 대기한 후, 현재 타임스탬프와 메시지를
    results.txt 파일에 UTF-8로 추가하는 간단한 작업입니다.
    """
    # 실제 AI 분석처럼 오래 걸리는 작업을 시뮬레이션
    time.sleep(10)

    # 현재 시간을 이쁘게 포맷팅
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    log_entry = f"[{timestamp}] - {message}\n"

    # 'a' 모드(append)로 파일을 열고, 인코딩을 'utf-8'로 지정
    with open("results.txt", "a", encoding="utf-8") as f:
        f.write(log_entry)

    return f"로그 '{log_entry.strip()}' 가 파일에 저장되었습니다."