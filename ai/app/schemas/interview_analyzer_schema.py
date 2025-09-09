from pydantic import BaseModel
from typing import List


class JobInfo(BaseModel):
    jobTitle: str
    requiredSkills: List[str]


class Question(BaseModel):
    questionText: str
    videoUrl: str


class CompanyInfo(BaseModel):
    companyName: str
    companyValues: List[str]
    jobDescription: str


class InterviewData(BaseModel):
    interviewId: str
    jobInfo: JobInfo
    questions: List[Question]
    coverLetter: str
    companyInfo: CompanyInfo
    interviewType: str
    userId: str
