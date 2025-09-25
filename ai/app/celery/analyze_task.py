# 표준 라이브러리
import os
import json
import logging


# 서드파티 라이브러리
import redis
from dotenv import load_dotenv

# 내부 애플리케이션 임포트
from app.config.celery_config import celery_app
from app.services.interview_analyzer import run_analysis

# .env 파일 로드
load_dotenv()

# 로거 설정
logger = logging.getLogger(__name__)



# Redis 클라이언트 설정
REDIS_URL = os.getenv("CELERY_RESULT_BACKEND")
redis_client = redis.from_url(REDIS_URL, decode_responses=True)

# 결과 파일을 저장할 디렉터리
RESULTS_DIR = "app/my_test/results"

# 결과를 저장할 Redis 큐 이름
QUEUE_NAME = "interview_analysis_queue"


def save_result_to_file(interview_id: str, result_data: dict):
    """분석 결과를 JSON 파일로 저장하는 함수 (테스트 및 디버깅용)."""

    try:
        # 디렉터리가 없으면 생성
        os.makedirs(RESULTS_DIR, exist_ok=True)
        file_path = os.path.join(RESULTS_DIR, f"{interview_id}.json")
        
        logger.info(f"분석 결과를 다음 경로에 저장합니다: {file_path}")
        
        # JSON 파일로 저장
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(result_data, f, ensure_ascii=False, indent=4)
            
        logger.info(f"파일 저장 완료: {file_path}")

    except Exception as e:
        logger.error(f"결과 파일 저장 중 오류 발생: {str(e)}", exc_info=True)


def push_result_to_queue(result_data: dict):
    """분석 결과를 Redis List(큐)에 추가하는 함수."""
    
    try:
        # 분석 결과(dict)를 JSON 문자열로 직렬화
        message = json.dumps(result_data, ensure_ascii=False)
        
        logger.info(f"분석 결과를 Redis 큐에 추가합니다: queue='{QUEUE_NAME}'")
        
        # LPUSH 명령어로 리스트의 왼쪽에 데이터 추가
        redis_client.lpush(QUEUE_NAME, message)
        
        logger.info("Redis 큐 추가 완료")

    except Exception as e:
        logger.error(f"Redis 큐 추가 중 오류 발생: {str(e)}", exc_info=True)


@celery_app.task(bind=True)
def analyze_interview(self, interview_data: dict):
    """
    Celery 워커에 의해 비동기적으로 실행될 면접 전체 종합 분석 태스크.

    Args:
        self: Celery 태스크 인스턴스 (자동 바인딩)
        interview_data (dict): 면접 관련 전체 데이터
    """
    
    # 로깅을 위한 면접 ID 추출
    interview_id = interview_data.get("interviewId", "N/A")
    logger.info(f"분석 태스크 시작: task_id={self.request.id}, interview_id={interview_id}")
    
    try:
        # 핵심 분석 서비스 함수 호출
        result = run_analysis(interview_data=interview_data)
        
        # 분석 결과가 없는 경우 예외 처리
        if result is None:
            raise Exception("분석 실패: run_analysis가 None을 반환했습니다.")
        
        logger.info(f"분석 태스크 완료: task_id={self.request.id}")

        # --- 테스트용 파일 저장 ---
        # if interview_id != "N/A":
        #     save_result_to_file(interview_id, result)
        # -------------------------

        # --- Redis 큐에 결과 발행 ---
        push_result_to_queue(result)
        # ---------------------------

        return f"분석 성공: interview_id={interview_id}"
        
    except Exception as e:
        # 태스크 실패 처리 및 로깅
        logger.error(f"분석 태스크 오류 발생: task_id={self.request.id}, error={str(e)}", exc_info=True)
        self.update_state(state='FAILURE', meta={'exc_type': type(e).__name__, 'exc_message': str(e)})
        raise