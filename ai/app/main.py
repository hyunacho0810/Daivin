from fastapi import FastAPI, BackgroundTasks
from contextlib import asynccontextmanager
from pydantic import BaseModel
# from celery.tasks import write_log_task

from app.routers.v1 import questions as v1_questions
from app.routers.v1 import session as v1_session
from app.routers.v1 import ws as v1_ws
from app.routers.v1 import vector as v1_vector

from app.services.vector_store import ChromaVS


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.vs = ChromaVS()
    yield

# FastAPI 앱 생성 (Lifespan 사용)
app = FastAPI(lifespan=lifespan)

app.include_router(v1_questions.router)
app.include_router(v1_session.router)
app.include_router(v1_ws.router)
app.include_router(v1_vector.router)

class TaskRequest(BaseModel):
    message: str

from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5500","http://127.0.0.1:5500","*"],  # 개발용
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "AI 분석 서버에 오신 것을 환영합니다. /start_task 로 POST 요청을 보내세요."}

@app.post("/start_task")
def start_task(request: TaskRequest):
    """
    분석 요청을 받아 Celery 작업 큐에 작업을 넣습니다.
    """
    # .delay()를 사용하여 Celery에게 비동기적으로 작업을 실행하라고 지시
    # task = write_log_task.delay(request.message)

    # 사용자에게는 작업이 시작되었음을 즉시 알림
    # return {"message": "작업이 시작되었습니다.", "task_id": task.id}