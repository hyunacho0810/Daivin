from pydantic import BaseModel
from typing import List

class GenerateReq(BaseModel):
    """
    요청: 큰 질문 생성 요청
    """
    company_id: str
    job_id: str
    interview_type: int  # 0=직무, 1=인성
    resume_text: str
    cd: str
    jd: str
    n_drafts: int = 6       #생성할 문답 총 개수

class Question(BaseModel):

    """
    질문 1개 단위
    """
    text: str                   #질문 텍스트
    competency: str             #역량 태그(문제해결, 커뮤니케이션 등)
    source_refs: List[str] = [] #출처 문서 정보


class GenerateResp(BaseModel):
    """
    응답: stage1(초안), final(최종)
    """
    stage1: List[Question]
    final: List[Question]