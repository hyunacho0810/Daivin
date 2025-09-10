# 표준 라이브러리
from typing import List

# 서드파티 라이브러리
from pydantic import BaseModel

# --- 분석 요청 데이터 스키마 --- #

class JobInfo(BaseModel):
    """지원 직무 정보 스키마"""
    jobTitle: str
    requiredSkills: List[str]

class Question(BaseModel):
    """개별 질문 및 답변 영상 URL 스키마"""
    questionText: str
    videoUrl: str

class CompanyInfo(BaseModel):
    """지원 회사 정보 스키마"""
    companyName: str
    companyValues: List[str]
    jobDescription: str

class InterviewData(BaseModel):
    """면접 분석을 위해 클라이언트로부터 받는 전체 데이터 스키마"""
    interviewId: str
    jobInfo: JobInfo
    questions: List[Question]
    coverLetter: str
    companyInfo: CompanyInfo
    interviewType: str
    userId: str