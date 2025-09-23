# 표준 라이브러리
from typing import List

# 서드파티 라이브러리
from pydantic import BaseModel

# --- 공통 스키마 --- #

class ScoreFeedback(BaseModel):
    """점수와 피드백을 포함하는 스키마"""
    score: int
    feedback: str

class ScaleFeedback(BaseModel):
    """척도(1~5)와 피드백을 포함하는 스키마"""
    scale: int
    feedback: str

# --- 1. 종합 분석 (OverallAnalysis) --- #

class OverallSummary(BaseModel):
    """종합 한줄평, 긍정적/부정적 포인트"""
    score: int
    headline: str
    positivePoints: List[str]
    negativePoints: List[str]

class OverallScores(BaseModel):
    """주요 역량별 점수 및 피드백"""
    jobExpertise: ScoreFeedback
    logicalThinking: ScoreFeedback
    communicationSkills: ScoreFeedback
    voice: ScaleFeedback
    behavior: ScaleFeedback
    vocabulary: ScaleFeedback

class TimelineEvent(BaseModel):
    """타임라인의 개별 이벤트"""
    # timestamp: str
    scale: int

class InterviewFlow(BaseModel):
    """면접 흐름 타임라인 및 피드백"""
    timeline: List[TimelineEvent]
    feedback: str

class ResponseCredibility(BaseModel):
    """답변 신뢰도 분석"""
    scale: int
    consistencyScore: int
    relevanceScore: int
    credibilityFeedback: str

class OverallAnalysis(BaseModel):
    """종합 분석 전체 구조"""
    feedback: str
    summary: OverallSummary
    scores: OverallScores
    interviewFlow: InterviewFlow
    responseCredibility: ResponseCredibility

# --- 2. 질문별 상세 분석 (DetailedAnalysis) --- #

class VideoAnalysisDetail(BaseModel):
    """영상 분석의 세부 항목 (목소리, 행동, 어휘)"""
    scale: int
    headline: str
    feedback: str

class VideoAnalysis(BaseModel):
    """영상 분석 (목소리, 행동, 어휘) 전체 구조"""
    voice: VideoAnalysisDetail
    behavior: VideoAnalysisDetail
    vocabulary: VideoAnalysisDetail

class AnswerEvaluation(BaseModel):
    """답변 내용 평가"""
    score: int
    strengths: List[str]
    weaknesses: List[str]

class DetailedAnalysisItem(BaseModel):
    """개별 질문에 대한 상세 분석 항목"""
    questionId: int
    question: str
    intent: str
    videoAnalysis: VideoAnalysis
    answerEvaluation: AnswerEvaluation
    modelAnswer: str
    predictedFollowUps: List[str]

# --- 3. 성장 분석 (ProgressAnalysis) --- #

class SkillAnalysis(BaseModel):
    """소프트 스킬 분석"""
    score: int
    feedback: str
    myKeywords: List[str]
    requiredKeywords: List[str]

class HardSkillAnalysis(BaseModel):
    """하드 스킬 분석"""
    score: int
    feedback: str
    myKeywords: List[str]
    requiredKeywords: List[str]

class ExperienceAnalysis(BaseModel):
    """경험 기반 역량 분석 (소프트/하드 스킬 포함)"""
    softSkills: SkillAnalysis
    hardSkills: HardSkillAnalysis

class RecommendedExperience(BaseModel):
    """추천 경험과 그 이유"""
    experience: str
    reason: str

class ProgressAnalysis(BaseModel):
    """성장 분석 전체 구조"""
    experienceAnalysis: ExperienceAnalysis
    recommendedExperiences: List[RecommendedExperience]
    otherCandidatesExperiences: List[str]

# --- 최종 분석 결과 루트 모델 --- #

class AnalysisResult(BaseModel):
    """모든 분석 결과를 통합하는 최종 루트 스키마"""
    interviewId: int
    overallAnalysis: OverallAnalysis
    detailedAnalysis: List[DetailedAnalysisItem]
    progressAnalysis: ProgressAnalysis