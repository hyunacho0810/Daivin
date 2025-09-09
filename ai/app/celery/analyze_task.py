import os
import json
from app.config.celery_config import celery_app
from app.services.interview_analyzer import run_analysis
from app.config.logger_config import logger # Import logger
# from app.tests.local_test_analyzer import run_holistic_analysis


def save_result_to_file(interview_id: str, result_data: dict):
    """분석 결과를 JSON 파일로 저장하는 테스트용 함수."""
    RESULTS_DIR = "app/my_test/results"
    try:
        os.makedirs(RESULTS_DIR, exist_ok=True)
        file_path = os.path.join(RESULTS_DIR, f"{interview_id}.json")
        
        logger.info(f"분석 결과를 다음 경로에 저장합니다: file_path={file_path}")
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(result_data, f, ensure_ascii=False, indent=4)
        logger.info("파일 저장 완료")

    except Exception as e:
        logger.error(f"결과 파일 저장 중 오류 발생: error={str(e)}", exc_info=True)




@celery_app.task(bind=True)
def analyze_interview(self, interview_data: dict):
    """
    Celery 워커에 의해 비동기적으로 실행될 면접 전체 종합 분석 태스크입니다.
    """
    interview_id = interview_data.get("interviewId", "N/A")
    logger.info(f"Celery task 시작: task_id={self.request.id}, interview_id={interview_id}")
    
    try:
        # 서비스 함수는 이제 전체 면접 데이터를 받아 처리합니다.
        result = run_analysis(interview_data=interview_data)
        if result is None:
            raise Exception("분석 실패: run_analysis가 None을 반환했습니다.")
        
        logger.info(f"Celery task 완료: task_id={self.request.id}")

        # --- 테스트용 파일 저장 함수 호출 ---
        if interview_id != "N/A":
            save_result_to_file(interview_id, result)
        # ----------------------------------

        return result
    except Exception as e:
        logger.error(f"Celery task 오류 발생: task_id={self.request.id}, error={str(e)}", exc_info=True)
        self.update_state(state='FAILURE', meta={'exc_type': type(e).__name__, 'exc_message': str(e)})
        raise