/**
 * 리포트 관련
 */
// 공통 타입
export type ScaleLabel = 1 | 2 | 3 | 4 | 5;
export type HumanLabel = '매우 나쁨' | '나쁨' | '보통' | '좋음' | '매우 좋음';

export type ScoreFeedback = {
  score: number;
  cohortAverage: number;
  feedback: string;
};

export type ScaleFeedback = {
  scale: ScaleLabel;
  feedback: string;
};

export type VideoAnalysis = {
  scale: ScaleLabel;
  headline: string;
  feedback: string;
};

export type TimelinePoint = {
  scale: ScaleLabel;
};

// 도메인 타입
export type Report = {
  interviewId: number;
  title: string;
  createdAt: string;
  overallAnalysis: {
    feedback: string;
    summary: {
      score: number;
      headline: string;
      positivePoints: string[];
      negativePoints: string[];
    };
    scores: {
      jobExpertise: ScoreFeedback;
      logicalThinking: ScoreFeedback;
      communicationSkills: ScoreFeedback;
      voice: ScaleFeedback;
      behavior: ScaleFeedback;
      vocabulary: ScaleFeedback;
    };
    interviewFlow: {
      timeline: TimelinePoint[];
      feedback: string;
    };
    responseCredibility: {
      scale: number;
      consistencyScore: number;
      relevanceScore: number;
      credibilityFeedback: string;
    };
  };
  detailedAnalysis: QuestionAnalysis[];
  progressAnalysis: {
    experienceAnalysis: {
      softSkills: {
        score: number;
        feedback: string;
        myKeywords: string[];
        requiredKeywords: string[];
      };
      hardSkills: {
        score: number;
        feedback: string;
        myKeywords: string[];
        requiredKeywords: string[];
      };
    };
    recommendedExperiences: Experience[];
    otherCandidatesExperiences: string[];
  };
};

// 질문별 피드백
export type QuestionAnalysis = {
  questionId: number;
  question: string;
  intent: string;
  videoAnalysis: {
    voice: VideoAnalysis;
    behavior: VideoAnalysis;
    vocabulary: VideoAnalysis;
  };
  answerEvaluation: {
    score: number;
    strengths: string[];
    weaknesses: string[];
  };
  modelAnswer: string;
  predictedFollowUps: string[];
};

export type Experience = {
  experience: string;
  reason: string;
};

export type Recording = {
  questionId: number;
  url: string;
  expiresAt: string;
};

export type RecordingList = {
  items: Recording[];
};
