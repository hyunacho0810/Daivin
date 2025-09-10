from fastapi import FastAPI
from app.routers.v1 import interview_analyzer_router

from app.celery import analyze_task 
import app.config.logger_config # Import logger config early

app = FastAPI()

# API v1 라우터 포함
app.include_router(interview_analyzer_router.router, prefix="/ai/v1", tags=["Video Analysis"])

@app.get("/")
def read_root():
    return {"message": "DAIVIN AI API"}
