from fastapi import FastAPI, BackgroundTasks
from pydantic import BaseModel
from celery.tasks import write_log_task

# FastAPI 앱 생성
app = FastAPI()

class TaskRequest(BaseModel):
    message: str

@app.get("/")
def read_root():
    return {"message": "AI 분석 서버에 오신 것을 환영합니다. /start_task 로 POST 요청을 보내세요."}

@app.post("/start_task")
def start_task(request: TaskRequest):
    """
    분석 요청을 받아 Celery 작업 큐에 작업을 넣습니다.
    """
    # .delay()를 사용하여 Celery에게 비동기적으로 작업을 실행하라고 지시
    task = write_log_task.delay(request.message)

    # 사용자에게는 작업이 시작되었음을 즉시 알림
    return {"message": "작업이 시작되었습니다.", "task_id": task.id}