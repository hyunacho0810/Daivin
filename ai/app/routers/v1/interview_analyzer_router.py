from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from celery.result import AsyncResult

from app.config.celery_config import celery_app
from app.schemas.interview_analyzer_schema import InterviewData

router = APIRouter()

@router.post("/analyze")
async def start_holistic_analysis(data: InterviewData):
    """
    면접 데이터 전체를 받아 종합 분석을 위한 단일 비동기 작업을 시작합니다.

    - **data**: InterviewData 스키마에 맞는 JSON 데이터

    **반환값**:
    - `task_id`: 시작된 전체 분석 작업의 고유 ID
    """
    if not data.questions:
        raise HTTPException(status_code=400, detail="분석할 질문 비디오가 없습니다.")

    # Pydantic 모델을 JSON 직렬화 가능한 dict로 변환하여 Celery에 전달
    interview_data_dict = data.model_dump()
    
    # 단일 Celery 태스크 호출
    task = celery_app.send_task(
        'app.celery.analyze_task.analyze_interview', 
        kwargs={'interview_data': interview_data_dict}
    )

    return JSONResponse(content={"task_id": task.id})


@router.get("/result/{task_id}")
async def get_analysis_result(task_id: str):
    """
    주어진 task_id에 해당하는 비디오 분석 결과를 조회하는 엔드포인트입니다.

    - **task_id**: 조회할 Celery 작업의 고유 ID

    **반환값**:
    - `status`: 작업 상태 (PENDING, SUCCESS, FAILURE 등)
    - `result`: 작업 완료 시 분석 결과, 실패 시 에러 정보
    """
    task_result = AsyncResult(task_id)

    if task_result.ready():
        if task_result.successful():
            return {"status": task_result.status, "result": task_result.result}
        else:
            # 태스크 실패 시, 에러 정보를 반환합니다.
            return JSONResponse(
                status_code=500,
                content={
                    "status": task_result.status,
                    "result": str(task_result.info)  # Exception 정보
                }
            )
    else:
        # 아직 처리 중인 경우
        return {"status": task_result.status, "result": "분석이 아직 진행 중입니다."}
