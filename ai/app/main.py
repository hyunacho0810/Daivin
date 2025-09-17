from fastapi import FastAPI, BackgroundTasks
from contextlib import asynccontextmanager
from pydantic import BaseModel
from app.celery import analyze_task 
import app.config.logger_config # Import logger config early

from app.routers.v1 import questions as v1_questions
from app.routers.v1 import session as v1_session
from app.routers.v1 import ws as v1_ws
from app.routers.v1 import vector as v1_vector
from app.routers.v1 import interview_analyzer_router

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

# API v1 라우터 포함
app.include_router(interview_analyzer_router.router, prefix="/ai/v1", tags=["Video Analysis"])

from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 개발용
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "DAIVIN AI API"}
