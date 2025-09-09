from pydantic import BaseModel
from typing import List

# Reusable base models
class ScoreFeedback(BaseModel):
    score: int
    feedback: str

class ScaleFeedback(BaseModel):
    scale: str
    feedback: str

# OverallAnalysis section
class OverallSummary(BaseModel):
    score: int
    headline: str
    positivePoints: List[str]
    negativePoints: List[str]

class OverallScores(BaseModel):
    jobExpertise: ScoreFeedback
    logicalThinking: ScoreFeedback
    communicationSkills: ScoreFeedback
    voice: ScaleFeedback
    behavior: ScaleFeedback
    vocabulary: ScaleFeedback

class TimelineEvent(BaseModel):
    timestamp: str
    type: str
    event: str

class InterviewFlow(BaseModel):
    timeline: List[TimelineEvent]
    feedback: str

class ResponseCredibility(BaseModel):
    scale: str
    consistencyScore: int
    relevanceScore: int
    credibilityFeedback: str

class OverallAnalysis(BaseModel):
    summary: OverallSummary
    scores: OverallScores
    interviewFlow: InterviewFlow
    responseCredibility: ResponseCredibility

# DetailedAnalysis section
class FollowUpQuestion(BaseModel):
    question: str
    intent: str

class VideoAnalysisDetail(BaseModel):
    scale: str
    headline: str
    feedback: str

class VideoAnalysis(BaseModel):
    voice: VideoAnalysisDetail
    behavior: VideoAnalysisDetail
    vocabulary: VideoAnalysisDetail

class AnswerEvaluation(BaseModel):
    score: int
    strengths: List[str]
    weaknesses: List[str]

class DetailedAnalysisItem(BaseModel):
    question: str
    intent: str
    followUpQuestions: List[FollowUpQuestion]
    videoAnalysis: VideoAnalysis
    answerEvaluation: AnswerEvaluation
    modelAnswer: str
    predictedFollowUps: List[str]

# ProgressAnalysis section
class SkillAnalysis(BaseModel):
    score: int
    strengths: List[str]
    weaknesses: List[str]

class HardSkillAnalysis(BaseModel):
    score: int
    feedback: str
    myKeywords: List[str]
    requiredKeywords: List[str]

class ExperienceAnalysis(BaseModel):
    softSkills: SkillAnalysis
    hardSkills: HardSkillAnalysis

class RecommendedExperience(BaseModel):
    experience: str
    reason: str

class ProgressAnalysis(BaseModel):
    experienceAnalysis: ExperienceAnalysis
    recommendedExperiences: List[RecommendedExperience]
    otherCandidatesExperiences: List[str]

# Root model
class AnalysisResult(BaseModel):
    overallAnalysis: OverallAnalysis
    detailedAnalysis: List[DetailedAnalysisItem]
    progressAnalysis: ProgressAnalysis
