# 서드파티 라이브러리
from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from celery.result import AsyncResult

# 내부 애플리케이션 임포트
from app.config.celery_config import celery_app
from app.schemas.interview_analyzer_schema import InterviewData

# API 라우터 인스턴스 생성
router = APIRouter()


@router.post("/analyze")
async def start_holistic_analysis(data: InterviewData):
    """
    면접 데이터 전체를 받아 종합 분석을 위한 비동기 작업을 시작하는 엔드포인트.

    Args:
        data (InterviewData): InterviewData 스키마에 맞는 요청 본문.

    Returns:
        JSONResponse: 시작된 Celery 태스크의 ID를 포함하는 JSON 응답.
    """
    # 요청 데이터에 분석할 질문이 있는지 확인
    if not data.questions:
        raise HTTPException(status_code=400, detail="분석할 질문 비디오가 없습니다.")

    # Pydantic 모델을 dict로 변환하여 Celery 태스크에 전달
    interview_data_dict = data.model_dump()
    
    # Celery 태스크를 비동기적으로 호출
    task = celery_app.send_task(
        'app.celery.analyze_task.analyze_interview', 
        kwargs={'interview_data': interview_data_dict}
    )

    # 태스크 ID를 클라이언트에게 반환
    return JSONResponse(content={"message": "작업이 성공적으로 시작되었습니다."})


@router.get("/result/{task_id}")
async def get_analysis_result(task_id: str):
    """
    주어진 task_id에 해당하는 비디오 분석 결과를 조회하는 엔드포인트.

    Args:
        task_id (str): 조회할 Celery 작업의 고유 ID.

    Returns:
        dict or JSONResponse: 작업 상태 및 결과를 포함하는 응답.
    """
    # task_id를 사용하여 비동기 작업 결과 객체를 가져옴
    task_result = AsyncResult(task_id)

    # 작업이 완료되었는지 확인
    if task_result.ready():
        # 작업이 성공적으로 완료된 경우
        if task_result.successful():
            return {"status": task_result.status, "result": task_result.result}
        # 작업이 실패한 경우
        else:
            return JSONResponse(
                status_code=500,
                content={
                    "status": task_result.status,
                    "result": str(task_result.info)  # 실패 원인(Exception 정보)을 문자열로 반환
                }
            )
    # 작업이 아직 진행 중인 경우
    else:
        return {"status": task_result.status, "result": "분석이 아직 진행 중입니다."}