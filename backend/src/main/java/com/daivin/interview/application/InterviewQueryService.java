package com.daivin.interview.application;

import com.daivin.interview.domain.Interview;
import com.daivin.interview.domain.InterviewRepository;
import com.daivin.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class InterviewQueryService {

    private final InterviewRepository interviewRepository;

    @Transactional(readOnly = true)
    public InterviewMeta getMetaBySessionId(UUID sessionId, Long currentUserId) {
        Interview interview = interviewRepository.findBySessionId(sessionId)
                .orElseThrow(() -> new NotFoundException("Interview not found"));

        if (!interview.getUserId().equals(currentUserId)) {
            // 권한 불일치 시 404 처리 (정보 노출 방지)
            throw new NotFoundException("Interview not found");
        }

        return new InterviewMeta(interview);
    }

    public record InterviewMeta(Interview interview) {}
}


