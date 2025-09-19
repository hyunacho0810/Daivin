package com.daivin.interview.application;

import com.daivin.interview.domain.Interview;
import com.daivin.interview.domain.InterviewRepository;
import com.daivin.interview.domain.InterviewStatus;
import com.daivin.shared.error.ConflictException;
import com.daivin.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import com.daivin.shared.time.DateUtil;

@Service
@RequiredArgsConstructor
public class InterviewJoinService {

    private final InterviewRepository interviewRepository;
    private final WsJwtTokenProvider wsJwtTokenProvider;

    @Value("${ws.url:${WS_URL:ws://localhost:8080/ws}}")
    private String wsUrl;

    @Value("${ws.token.ttl-seconds:${WS_TOKEN_TTL_SECONDS:900}}")
    private long wsTtlSeconds;

    @Transactional(readOnly = true)
    public JoinToken issueJoinToken(UUID sessionId, Long currentUserId) {
        Interview interview = interviewRepository.findBySessionId(sessionId)
                .orElseThrow(() -> new NotFoundException("Interview not found"));

        if (!interview.getUserId().equals(currentUserId)) {
            // 정보 노출 방지: 404로 응답하거나, 403으로 분리할 수도 있음
            throw new NotFoundException("Interview not found");
        }

        if (interview.getStatus() == InterviewStatus.FAILED) {
            throw new ConflictException("Interview is not available to join");
        }

        Instant now = Instant.now();
        Instant exp = now.plusSeconds(wsTtlSeconds);
        String token = wsJwtTokenProvider.createToken(
                Map.of(
                        "sid", sessionId.toString(),
                        "uid", String.valueOf(currentUserId)
                ),
                DateUtil.toDate(exp)
        );
        return new JoinToken(wsUrl, token);
    }

    public record JoinToken(String wsUrl, String wsToken) {}
}


