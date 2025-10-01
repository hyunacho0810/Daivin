package com.daivin.interview.application;

import com.daivin.interview.domain.Interview;
import com.daivin.interview.domain.InterviewRepository;
import com.daivin.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class InterviewCommandService {

    private final InterviewRepository interviewRepository;

    @Transactional
    public Interview create(Long userId,
                            Long companyId,
                            Long jobId,
                            Long formSubmissionId,
                            int interviewType,
                            String title) {
        var interview = Interview.create(userId, companyId, jobId, formSubmissionId, interviewType, title);
        return interviewRepository.save(interview);
    }

    /** 소유자 검증 후 삭제 */
    @Transactional
    public void delete(Long interviewId, Long currentUserId) {
        var interview = interviewRepository.findById(interviewId)
                .orElseThrow(() -> new NotFoundException("Interview not found"));
        if (!interview.getUserId().equals(currentUserId)) {
            // 정보 노출 방지를 위해 404로 응답
            throw new NotFoundException("Interview not found");
        }
        interviewRepository.deleteById(interviewId);
    }
}


