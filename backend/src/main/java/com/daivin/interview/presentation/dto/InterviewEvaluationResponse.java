package com.daivin.interview.presentation.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record InterviewEvaluationResponse(
        Long interviewId,
        String title,
        LocalDateTime createdAt,
        OverallAnalysis overallAnalysis,
        List<QuestionDetail> detailedAnalysis,
        ProgressAnalysis progressAnalysis
) {

    public static record OverallAnalysis(
            String feedback,
            Summary summary,
            Scores scores,
            InterviewFlow interviewFlow,
            ResponseCredibility responseCredibility
    ) {}

    public static record Summary(
            Integer score,
            String headline,
            List<String> positivePoints,
            List<String> negativePoints
    ) {}

    public static record Scores(
            CategoryScore jobExpertise,
            CategoryScore logicalThinking,
            CategoryScore communicationSkills,
            ScaleFeedback voice,
            ScaleFeedback behavior,
            ScaleFeedback vocabulary
    ) {}

    public static record CategoryScore(
            Integer score,
            Double cohortAverage,
            String feedback
    ) {}

    public static record ScaleFeedback(
            Integer scale,
            String feedback
    ) {}

    public static record InterviewFlow(
            List<Map<String, Object>> timeline,
            String feedback
    ) {}

    public static record ResponseCredibility(
            Integer scale,
            Integer consistencyScore,
            Integer relevanceScore,
            String credibilityFeedback
    ) {}

    public static record QuestionDetail(
            Long questionId,
            String question,
            String videoUrl,
            String intent,
            VideoAnalysis videoAnalysis,
            AnswerEvaluation answerEvaluation,
            String modelAnswer,
            List<String> predictedFollowUps
    ) {}

    public static record VideoAnalysis(
            VoiceBehaviorVocabulary voice,
            VoiceBehaviorVocabulary behavior,
            VoiceBehaviorVocabulary vocabulary
    ) {}

    public static record VoiceBehaviorVocabulary(
            Integer scale,
            String headline,
            String feedback
    ) {}

    public static record AnswerEvaluation(
            Integer score,
            List<String> strengths,
            List<String> weaknesses
    ) {}

    public static record ProgressAnalysis(
            ExperienceAnalysis experienceAnalysis,
            List<Map<String, Object>> recommendedExperiences,
            List<String> otherCandidatesExperiences
    ) {}

    public static record ExperienceAnalysis(
        SoftHard softSkills,
        SoftHard hardSkills
    ) {}

    public static record SoftHard(
            Integer score,
            String feedback,
            List<String> myKeywords,
            List<String> requiredKeywords
    ) {}
}


