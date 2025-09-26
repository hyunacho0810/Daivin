package com.daivin.user.application;

import com.daivin.interview.domain.Interview;
import com.daivin.interview.domain.InterviewRepository;
import com.daivin.submission.domain.SubmissionRepository;
import com.daivin.user.presentation.dto.UserStatisticsResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserStatisticsService {

    private final SubmissionRepository submissionRepository;
    private final InterviewRepository interviewRepository;
    private final NamedParameterJdbcTemplate jdbcTemplate;

    public UserStatisticsResponse getStatistics(Long userId) {
        long submissionCount = submissionRepository.countByUserId(userId);
        long interviewCount = interviewRepository.countByUserId(userId);

        List<Long> interviewIds = interviewRepository.findByUserId(userId)
                .stream()
                .map(Interview::getId)
                .toList();

        double averageScore = 0.0;
        if (interviewIds != null && !interviewIds.isEmpty()) {
            averageScore = getAverageScoreForInterviews(interviewIds);
        }

        return new UserStatisticsResponse(submissionCount, interviewCount, averageScore);
    }

    private double getAverageScoreForInterviews(List<Long> interviewIds) {
        String sql = "SELECT AVG(overall_score) FROM interview_evaluations WHERE interview_id IN (:interviewIds)";
        MapSqlParameterSource parameters = new MapSqlParameterSource();
        parameters.addValue("interviewIds", interviewIds);

        Double average = jdbcTemplate.queryForObject(sql, parameters, Double.class);
        return average != null ? average : 0.0;
    }
}
