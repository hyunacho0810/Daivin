package com.daivin.interview.application;

import com.daivin.interview.domain.Interview;
import com.daivin.interview.domain.InterviewRepository;
import com.daivin.interview.presentation.dto.InterviewEvaluationResponse;
import com.daivin.shared.cdn.CloudFrontUrlSignerService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.daivin.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class InterviewEvaluationQueryService {

    private final NamedParameterJdbcTemplate jdbc;
    private final InterviewRepository interviewRepository;
    private final CloudFrontUrlSignerService cfSigner;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Transactional(readOnly = true)
    public InterviewEvaluationResponse getEvaluation(Long interviewId, Long currentUserId) {
        Interview interview = interviewRepository.findById(interviewId).orElseThrow(() -> new NotFoundException("Interview not found"));
        if (!interview.getUserId().equals(currentUserId)) {
            throw new NotFoundException("Interview not found");
        }

        var cohort = getCohortAverages(interview.getCompanyId(), interview.getJobId());
        var overall = getOverall(interviewId, cohort);
        var details = getDetails(interviewId);
        var progress = getProgress(interviewId);
        return new InterviewEvaluationResponse(interviewId, interview.getTitle(), interview.getCreatedAt(), overall, details, progress);
    }

    private InterviewEvaluationResponse.OverallAnalysis getOverall(Long interviewId, Map<String, Double> cohortAvg) {
        String sql = "SELECT * FROM interview_evaluations WHERE interview_id = :iid";
        MapSqlParameterSource p = new MapSqlParameterSource("iid", interviewId);
        List<InterviewEvaluationResponse.OverallAnalysis> rows = jdbc.query(sql, p, new RowMapper<>() {
            @Override
            public InterviewEvaluationResponse.OverallAnalysis mapRow(@org.springframework.lang.NonNull ResultSet rs, int rowNum) throws SQLException {
                InterviewEvaluationResponse.Summary summary = new InterviewEvaluationResponse.Summary(
                        getInteger(rs, "overall_score"),
                        rs.getString("overall_headline"),
                        readStringList(rs.getString("positive_points_json")),
                        readStringList(rs.getString("negative_points_json"))
                );

                InterviewEvaluationResponse.Scores scores = new InterviewEvaluationResponse.Scores(
                        new InterviewEvaluationResponse.CategoryScore(getInteger(rs, "job_expertise_score"), cohortAvg.get("job_expertise"), rs.getString("job_expertise_feedback")),
                        new InterviewEvaluationResponse.CategoryScore(getInteger(rs, "logical_thinking_score"), cohortAvg.get("logical_thinking"), rs.getString("logical_thinking_feedback")),
                        new InterviewEvaluationResponse.CategoryScore(getInteger(rs, "communication_skills_score"), cohortAvg.get("communication_skills"), rs.getString("communication_skills_feedback")),
                        new InterviewEvaluationResponse.ScaleFeedback(getInteger(rs, "voice_scale"), rs.getString("voice_feedback")),
                        new InterviewEvaluationResponse.ScaleFeedback(getInteger(rs, "behavior_scale"), rs.getString("behavior_feedback")),
                        new InterviewEvaluationResponse.ScaleFeedback(getInteger(rs, "vocabulary_scale"), rs.getString("vocabulary_feedback"))
                );

                InterviewEvaluationResponse.InterviewFlow flow = new InterviewEvaluationResponse.InterviewFlow(
                        readListOfMap(rs.getString("flow_timeline_json")),
                        rs.getString("flow_feedback")
                );

                InterviewEvaluationResponse.ResponseCredibility cred = new InterviewEvaluationResponse.ResponseCredibility(
                        getInteger(rs, "credibility_scale"),
                        getInteger(rs, "consistency_score"),
                        getInteger(rs, "relevance_score"),
                        rs.getString("credibility_feedback")
                );

                return new InterviewEvaluationResponse.OverallAnalysis(
                        rs.getString("overall_feedback"),
                        summary,
                        scores,
                        flow,
                        cred
                );
            }
        });
        return rows.isEmpty() ? null : rows.get(0);
    }

    private List<InterviewEvaluationResponse.QuestionDetail> getDetails(Long interviewId) {
        String sql = "SELECT qe.*, qr.file_key FROM question_evaluations qe " +
                "LEFT JOIN question_recordings qr ON qe.interview_question_id = qr.interview_question_id " +
                "WHERE qe.interview_id = :iid ORDER BY qe.interview_question_id ASC";
        MapSqlParameterSource p = new MapSqlParameterSource("iid", interviewId);
        return jdbc.query(sql, p, new RowMapper<>() {
            @Override
            public InterviewEvaluationResponse.QuestionDetail mapRow(@org.springframework.lang.NonNull ResultSet rs, int rowNum) throws SQLException {
                InterviewEvaluationResponse.VoiceBehaviorVocabulary voice = new InterviewEvaluationResponse.VoiceBehaviorVocabulary(
                        getInteger(rs, "video_voice_scale"),
                        rs.getString("video_voice_headline"),
                        rs.getString("video_voice_feedback")
                );
                InterviewEvaluationResponse.VoiceBehaviorVocabulary behavior = new InterviewEvaluationResponse.VoiceBehaviorVocabulary(
                        getInteger(rs, "video_behavior_scale"),
                        rs.getString("video_behavior_headline"),
                        rs.getString("video_behavior_feedback")
                );
                InterviewEvaluationResponse.VoiceBehaviorVocabulary vocabulary = new InterviewEvaluationResponse.VoiceBehaviorVocabulary(
                        getInteger(rs, "video_vocabulary_scale"),
                        rs.getString("video_vocabulary_headline"),
                        rs.getString("video_vocabulary_feedback")
                );

                InterviewEvaluationResponse.VideoAnalysis videoAnalysis = new InterviewEvaluationResponse.VideoAnalysis(voice, behavior, vocabulary);

                InterviewEvaluationResponse.AnswerEvaluation answerEvaluation = new InterviewEvaluationResponse.AnswerEvaluation(
                        getInteger(rs, "answer_score"),
                        readStringList(rs.getString("strengths_json")),
                        readStringList(rs.getString("weaknesses_json"))
                );

                String fileKey = rs.getString("file_key");
                String videoUrl = (fileKey != null) ? cfSigner.sign(fileKey, Duration.ofHours(1)) : null;

                return new InterviewEvaluationResponse.QuestionDetail(
                        rs.getLong("interview_question_id"),
                        rs.getString("question_text"),
                        videoUrl,
                        rs.getString("intent"),
                        videoAnalysis,
                        answerEvaluation,
                        rs.getString("model_answer"),
                        readStringList(rs.getString("predicted_followups_json"))
                );
            }
        });
    }

    private InterviewEvaluationResponse.ProgressAnalysis getProgress(Long interviewId) {
        String sql = "SELECT * FROM interview_evaluations WHERE interview_id = :iid";
        MapSqlParameterSource p = new MapSqlParameterSource("iid", interviewId);
        List<InterviewEvaluationResponse.ProgressAnalysis> rows = jdbc.query(sql, p, new RowMapper<>() {
            @Override
            public InterviewEvaluationResponse.ProgressAnalysis mapRow(@org.springframework.lang.NonNull ResultSet rs, int rowNum) throws SQLException {
                InterviewEvaluationResponse.SoftHard soft = new InterviewEvaluationResponse.SoftHard(
                        getInteger(rs, "soft_skills_score"),
                        rs.getString("soft_skills_feedback"),
                        readStringList(rs.getString("soft_skills_my_keywords_json")),
                        readStringList(rs.getString("soft_skills_required_keywords_json"))
                );
                InterviewEvaluationResponse.SoftHard hard = new InterviewEvaluationResponse.SoftHard(
                        getInteger(rs, "hard_skills_score"),
                        rs.getString("hard_skills_feedback"),
                        readStringList(rs.getString("hard_skills_my_keywords_json")),
                        readStringList(rs.getString("hard_skills_required_keywords_json"))
                );
                InterviewEvaluationResponse.ExperienceAnalysis exp = new InterviewEvaluationResponse.ExperienceAnalysis(soft, hard);
                return new InterviewEvaluationResponse.ProgressAnalysis(
                        exp,
                        readListOfMap(rs.getString("recommended_exps_json")),
                        readStringList(rs.getString("other_candidates_exps"))
                );
            }
        });
        return rows.isEmpty() ? null : rows.get(0);
    }

    private Map<String, Double> getCohortAverages(Long companyId, Long jobId) {
        String sql = "SELECT AVG(ev.job_expertise_score) AS avg_job, AVG(ev.logical_thinking_score) AS avg_logical, AVG(ev.communication_skills_score) AS avg_comm " +
                "FROM interview_evaluations ev JOIN interviews i ON i.id = ev.interview_id " +
                "WHERE i.company_id = :cid AND i.job_id = :jid AND i.status = 'COMPLETED'";
        MapSqlParameterSource p = new MapSqlParameterSource()
                .addValue("cid", companyId)
                .addValue("jid", jobId);
        return jdbc.query(sql, p, rs -> {
            if (rs.next()) {
                Double avgJob = getNullableDouble(rs, "avg_job");
                Double avgLogical = getNullableDouble(rs, "avg_logical");
                Double avgComm = getNullableDouble(rs, "avg_comm");
                return java.util.Map.of(
                        "job_expertise", avgJob,
                        "logical_thinking", avgLogical,
                        "communication_skills", avgComm
                );
            }
            return java.util.Map.of("job_expertise", null, "logical_thinking", null, "communication_skills", null);
        });
    }

    private Double getNullableDouble(ResultSet rs, String col) throws SQLException {
        double v = rs.getDouble(col);
        return rs.wasNull() ? null : v;
    }

    private Integer getInteger(ResultSet rs, String col) throws SQLException {
        int v = rs.getInt(col);
        return rs.wasNull() ? null : v;
    }

    private List<String> readStringList(String json) {
        if (json == null) return null;
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>(){});
        } catch (Exception e) {
            return null;
        }
    }

    private List<Map<String, Object>> readListOfMap(String json) {
        if (json == null) return null;
        try {
            return objectMapper.readValue(json, new TypeReference<List<Map<String, Object>>>(){});
        } catch (Exception e) {
            return null;
        }
    }
}


