package com.daivin.interview.application;

import com.daivin.interview.domain.Interview;
import com.daivin.interview.domain.InterviewRepository;
import com.daivin.interview.domain.InterviewStatus;
import com.daivin.notification.application.AfterCommitRunner;
import com.daivin.notification.application.NotificationAppService;
import com.daivin.notification.application.NotificationGateway;
import com.daivin.submission.domain.Submission;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class InterviewEvaluationIngestService {

    private final NamedParameterJdbcTemplate jdbc;
    private final InterviewRepository interviewRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private final NotificationGateway notify;
    private final AfterCommitRunner afterCommit;

    private final NotificationAppService notificationAppService;

    @Value("${media.prefix.recordings:recordings}")
    private String recordingsPrefix;

    @Transactional
    public void ingest(String messageJson) throws Exception {
        JsonNode root = objectMapper.readTree(messageJson);
        long interviewId = root.path("interviewId").asLong();
        JsonNode overall = root.path("overallAnalysis");
        JsonNode detailed = root.path("detailedAnalysis");
        JsonNode progress = root.path("progressAnalysis");

        // FK 선검증: 존재하지 않는 인터뷰면 무시하고 경고 로그
        Interview iv = interviewRepository.findById(interviewId).orElse(null);
        if (iv == null) {
            org.slf4j.LoggerFactory.getLogger(InterviewEvaluationIngestService.class)
                    .warn("Skip ingest: interview not found. interviewId={}", interviewId);
            return;
        }

        upsertInterviewEvaluations(interviewId, overall, progress);
        upsertQuestionEvaluations(interviewId, detailed);

        iv.setStatus(InterviewStatus.COMPLETED);
        interviewRepository.save(iv);

        // 분석 완료 후 로컬 영상 정리
        cleanupLocalRecordings(interviewId);

        notifySubmittedAfterCommit(iv);
    }

    private void notifySubmittedAfterCommit(Interview iv) {
        notificationAppService.createAndPushAfterCommit(
                iv.getUserId(),
                "INTERVIEW_EVALUATION_COMPLETED",
                iv.getId(),                           // interviewId 없으면 null
                iv.getTitle(),                 // 필요 없으면 null
                iv.getStatus().name(),
                Map.of("InterviewId", iv.getId())
        );
    }

    /**
     * 컨슈머에서 ingest 실패 시 호출: 인터뷰를 FAILED로 표시하고 재시도 메타 갱신
     */
    @Transactional
    public void markFailed(String messageJson, String errorMessage) throws Exception {
        try {
            JsonNode root = objectMapper.readTree(messageJson);
            long interviewId = root.path("interviewId").asLong();
            Interview iv = interviewRepository.findById(interviewId).orElse(null);
            if (iv == null) return;
            int cnt = Math.max(0, iv.getAnalysisRetryCount()) + 1; // 즉시 증가하지 않고 스케줄러에서 증가해도 되지만, 장애 표면화를 위해 1회 증가
            if (cnt >= Integer.parseInt(System.getenv().getOrDefault("ANALYZE_MAX_RETRY", "3"))) {
                iv.setStatus(InterviewStatus.EXHAUSTED);
            } else {
                iv.setStatus(InterviewStatus.FAILED);
            }
            iv.setAnalysisRetryCount(cnt);
            iv.setAnalysisLastError(errorMessage);
            long backoffMin = Math.min(60, (long) Math.pow(2, cnt));
            iv.setAnalysisNextRetryAt(java.time.LocalDateTime.now().plusMinutes(backoffMin));
            interviewRepository.save(iv);
        } catch (Exception ignore) {
            // 파싱 실패는 무시
        }
    }

    private void cleanupLocalRecordings(long interviewId) {
        String base = System.getenv().getOrDefault("MEDIA_SHARED_DIR", "/shared/media");
        Path dir = Path.of(base).resolve(recordingsPrefix).resolve(String.valueOf(interviewId));
        try {
            if (Files.exists(dir)) {
                // 파일 먼저 삭제 후 디렉터리 삭제
                try (var walk = Files.walk(dir)) {
                    walk.sorted(Comparator.reverseOrder()).forEach(p -> {
                        try { Files.deleteIfExists(p); } catch (Exception ignore) {}
                    });
                }
            }
        } catch (Exception e) {
            org.slf4j.LoggerFactory.getLogger(InterviewEvaluationIngestService.class)
                    .warn("Failed to cleanup local recordings for interview {}: {}", interviewId, e.getMessage());
        }
    }

    private void upsertInterviewEvaluations(long interviewId, JsonNode overall, JsonNode progress) {
        String sql = """
                INSERT INTO interview_evaluations (
                  interview_id,
                  overall_score, overall_headline, overall_feedback,
                  positive_points_json, negative_points_json,
                  job_expertise_score, job_expertise_feedback,
                  logical_thinking_score, logical_thinking_feedback,
                  communication_skills_score, communication_skills_feedback,
                  voice_scale, voice_feedback,
                  behavior_scale, behavior_feedback,
                  vocabulary_scale, vocabulary_feedback,
                  flow_timeline_json, flow_feedback,
                  credibility_scale, consistency_score, relevance_score, credibility_feedback,
                  soft_skills_score, soft_skills_feedback,
                  hard_skills_score, hard_skills_feedback,
                  soft_skills_my_keywords_json, soft_skills_required_keywords_json,
                  hard_skills_my_keywords_json, hard_skills_required_keywords_json,
                  experience_keywords_json, recommended_exps_json, other_candidates_exps
                ) VALUES (
                  :iid,
                  :overall_score, :overall_headline, :overall_feedback,
                  :positive_points_json, :negative_points_json,
                  :job_expertise_score, :job_expertise_feedback,
                  :logical_thinking_score, :logical_thinking_feedback,
                  :communication_skills_score, :communication_skills_feedback,
                  :voice_scale, :voice_feedback,
                  :behavior_scale, :behavior_feedback,
                  :vocabulary_scale, :vocabulary_feedback,
                  :flow_timeline_json, :flow_feedback,
                  :credibility_scale, :consistency_score, :relevance_score, :credibility_feedback,
                  :soft_skills_score, :soft_skills_feedback,
                  :hard_skills_score, :hard_skills_feedback,
                  :soft_skills_my_keywords_json, :soft_skills_required_keywords_json,
                  :hard_skills_my_keywords_json, :hard_skills_required_keywords_json,
                  :experience_keywords_json, :recommended_exps_json, :other_candidates_exps
                )
                ON DUPLICATE KEY UPDATE
                  overall_score = VALUES(overall_score),
                  overall_headline = VALUES(overall_headline),
                  overall_feedback = VALUES(overall_feedback),
                  positive_points_json = VALUES(positive_points_json),
                  negative_points_json = VALUES(negative_points_json),
                  job_expertise_score = VALUES(job_expertise_score),
                  job_expertise_feedback = VALUES(job_expertise_feedback),
                  logical_thinking_score = VALUES(logical_thinking_score),
                  logical_thinking_feedback = VALUES(logical_thinking_feedback),
                  communication_skills_score = VALUES(communication_skills_score),
                  communication_skills_feedback = VALUES(communication_skills_feedback),
                  voice_scale = VALUES(voice_scale),
                  voice_feedback = VALUES(voice_feedback),
                  behavior_scale = VALUES(behavior_scale),
                  behavior_feedback = VALUES(behavior_feedback),
                  vocabulary_scale = VALUES(vocabulary_scale),
                  vocabulary_feedback = VALUES(vocabulary_feedback),
                  flow_timeline_json = VALUES(flow_timeline_json),
                  flow_feedback = VALUES(flow_feedback),
                  credibility_scale = VALUES(credibility_scale),
                  consistency_score = VALUES(consistency_score),
                  relevance_score = VALUES(relevance_score),
                  credibility_feedback = VALUES(credibility_feedback),
                  soft_skills_score = VALUES(soft_skills_score),
                  soft_skills_feedback = VALUES(soft_skills_feedback),
                  hard_skills_score = VALUES(hard_skills_score),
                  hard_skills_feedback = VALUES(hard_skills_feedback),
                  soft_skills_my_keywords_json = VALUES(soft_skills_my_keywords_json),
                  soft_skills_required_keywords_json = VALUES(soft_skills_required_keywords_json),
                  hard_skills_my_keywords_json = VALUES(hard_skills_my_keywords_json),
                  hard_skills_required_keywords_json = VALUES(hard_skills_required_keywords_json),
                  experience_keywords_json = VALUES(experience_keywords_json),
                  recommended_exps_json = VALUES(recommended_exps_json),
                  other_candidates_exps = VALUES(other_candidates_exps)
                """;

        MapSqlParameterSource p = new MapSqlParameterSource();
        p.addValue("iid", interviewId);

        JsonNode summary = overall.path("summary");
        p.addValue("overall_score", summary.path("score").isNumber() ? summary.path("score").asInt() : null);
        p.addValue("overall_headline", summary.path("headline").asText(null));
        p.addValue("overall_feedback", overall.path("feedback").asText(null));

        p.addValue("positive_points_json", toJsonString(summary.path("positivePoints")));
        p.addValue("negative_points_json", toJsonString(summary.path("negativePoints")));

        JsonNode scores = overall.path("scores");
        p.addValue("job_expertise_score", scores.path("jobExpertise").path("score").isNumber() ? scores.path("jobExpertise").path("score").asInt() : null);
        p.addValue("job_expertise_feedback", scores.path("jobExpertise").path("feedback").asText(null));
        p.addValue("logical_thinking_score", scores.path("logicalThinking").path("score").isNumber() ? scores.path("logicalThinking").path("score").asInt() : null);
        p.addValue("logical_thinking_feedback", scores.path("logicalThinking").path("feedback").asText(null));
        p.addValue("communication_skills_score", scores.path("communicationSkills").path("score").isNumber() ? scores.path("communicationSkills").path("score").asInt() : null);
        p.addValue("communication_skills_feedback", scores.path("communicationSkills").path("feedback").asText(null));

        p.addValue("voice_scale", scores.path("voice").path("scale").isNumber() ? scores.path("voice").path("scale").asInt() : null);
        p.addValue("voice_feedback", scores.path("voice").path("feedback").asText(null));
        p.addValue("behavior_scale", scores.path("behavior").path("scale").isNumber() ? scores.path("behavior").path("scale").asInt() : null);
        p.addValue("behavior_feedback", scores.path("behavior").path("feedback").asText(null));
        p.addValue("vocabulary_scale", scores.path("vocabulary").path("scale").isNumber() ? scores.path("vocabulary").path("scale").asInt() : null);
        p.addValue("vocabulary_feedback", scores.path("vocabulary").path("feedback").asText(null));

        JsonNode flow = overall.path("interviewFlow");
        p.addValue("flow_timeline_json", toJsonString(flow.path("timeline")));
        p.addValue("flow_feedback", flow.path("feedback").asText(null));

        JsonNode cred = overall.path("responseCredibility");
        p.addValue("credibility_scale", cred.path("scale").isNumber() ? cred.path("scale").asInt() : null);
        p.addValue("consistency_score", cred.path("consistencyScore").isNumber() ? cred.path("consistencyScore").asInt() : null);
        p.addValue("relevance_score", cred.path("relevanceScore").isNumber() ? cred.path("relevanceScore").asInt() : null);
        p.addValue("credibility_feedback", cred.path("credibilityFeedback").asText(null));

        JsonNode exp = progress.path("experienceAnalysis");
        p.addValue("soft_skills_score", exp.path("softSkills").path("score").isNumber() ? exp.path("softSkills").path("score").asInt() : null);
        p.addValue("soft_skills_feedback", exp.path("softSkills").path("feedback").asText(null));
        p.addValue("hard_skills_score", exp.path("hardSkills").path("score").isNumber() ? exp.path("hardSkills").path("score").asInt() : null);
        p.addValue("hard_skills_feedback", exp.path("hardSkills").path("feedback").asText(null));

        // 키워드
        p.addValue("soft_skills_my_keywords_json", toJsonString(exp.path("softSkills").path("myKeywords")));
        p.addValue("soft_skills_required_keywords_json", toJsonString(exp.path("softSkills").path("requiredKeywords")));
        p.addValue("hard_skills_my_keywords_json", toJsonString(exp.path("hardSkills").path("myKeywords")));
        p.addValue("hard_skills_required_keywords_json", toJsonString(exp.path("hardSkills").path("requiredKeywords")));

        // 하위 호환: 상위 레벨 myKeywords도 유지 저장
        p.addValue("experience_keywords_json", toJsonString(exp.path("myKeywords")));
        p.addValue("recommended_exps_json", toJsonString(progress.path("recommendedExperiences")));
        p.addValue("other_candidates_exps", toJsonString(progress.path("otherCandidatesExperiences")));

        jdbc.update(sql, p);
    }

    private void upsertQuestionEvaluations(long interviewId, JsonNode detailed) {
        if (detailed == null || !detailed.isArray()) return;

        String sql = """
                INSERT INTO question_evaluations (
                  interview_id, interview_question_id,
                  question_text, intent,
                  followups_actual_json,
                  video_voice_scale, video_voice_headline, video_voice_feedback,
                  video_behavior_scale, video_behavior_headline, video_behavior_feedback,
                  video_vocabulary_scale, video_vocabulary_headline, video_vocabulary_feedback,
                  answer_score, strengths_json, weaknesses_json,
                  model_answer, predicted_followups_json
                ) VALUES (
                  :iid, :qid,
                  :q_text, :intent,
                  :followups,
                  :vv_scale, :vv_headline, :vv_feedback,
                  :vb_scale, :vb_headline, :vb_feedback,
                  :vvocab_scale, :vvocab_headline, :vvocab_feedback,
                  :ans_score, :strengths, :weaknesses,
                  :model_answer, :predicted
                )
                ON DUPLICATE KEY UPDATE
                  question_text = VALUES(question_text),
                  intent = VALUES(intent),
                  followups_actual_json = VALUES(followups_actual_json),
                  video_voice_scale = VALUES(video_voice_scale),
                  video_voice_headline = VALUES(video_voice_headline),
                  video_voice_feedback = VALUES(video_voice_feedback),
                  video_behavior_scale = VALUES(video_behavior_scale),
                  video_behavior_headline = VALUES(video_behavior_headline),
                  video_behavior_feedback = VALUES(video_behavior_feedback),
                  video_vocabulary_scale = VALUES(video_vocabulary_scale),
                  video_vocabulary_headline = VALUES(video_vocabulary_headline),
                  video_vocabulary_feedback = VALUES(video_vocabulary_feedback),
                  answer_score = VALUES(answer_score),
                  strengths_json = VALUES(strengths_json),
                  weaknesses_json = VALUES(weaknesses_json),
                  model_answer = VALUES(model_answer),
                  predicted_followups_json = VALUES(predicted_followups_json)
                """;

        for (JsonNode item : detailed) {
            long qid = item.path("questionId").asLong();
            MapSqlParameterSource p = new MapSqlParameterSource();
            p.addValue("iid", interviewId);
            p.addValue("qid", qid);
            p.addValue("q_text", item.path("question").asText(null));
            p.addValue("intent", item.path("intent").asText(null));
            p.addValue("followups", toJsonString(item.path("followUpQuestions")));

            JsonNode va = item.path("videoAnalysis");
            p.addValue("vv_scale", va.path("voice").path("scale").isNumber() ? va.path("voice").path("scale").asInt() : null);
            p.addValue("vv_headline", va.path("voice").path("headline").asText(null));
            p.addValue("vv_feedback", va.path("voice").path("feedback").asText(null));

            p.addValue("vb_scale", va.path("behavior").path("scale").isNumber() ? va.path("behavior").path("scale").asInt() : null);
            p.addValue("vb_headline", va.path("behavior").path("headline").asText(null));
            p.addValue("vb_feedback", va.path("behavior").path("feedback").asText(null));

            p.addValue("vvocab_scale", va.path("vocabulary").path("scale").isNumber() ? va.path("vocabulary").path("scale").asInt() : null);
            p.addValue("vvocab_headline", va.path("vocabulary").path("headline").asText(null));
            p.addValue("vvocab_feedback", va.path("vocabulary").path("feedback").asText(null));

            JsonNode ans = item.path("answerEvaluation");
            p.addValue("ans_score", ans.path("score").isNumber() ? ans.path("score").asInt() : null);
            p.addValue("strengths", toJsonString(ans.path("strengths")));
            p.addValue("weaknesses", toJsonString(ans.path("weaknesses")));

            p.addValue("model_answer", item.path("modelAnswer").asText(null));
            p.addValue("predicted", toJsonString(item.path("predictedFollowUps")));

            jdbc.update(sql, p);
        }
    }

    private String toJsonString(JsonNode node) {
        if (node == null || node.isMissingNode() || node.isNull()) return null;
        try { return objectMapper.writeValueAsString(node); } catch (Exception e) { return null; }
    }

}


