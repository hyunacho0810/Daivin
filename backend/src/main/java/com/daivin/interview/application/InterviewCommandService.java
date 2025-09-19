package com.daivin.interview.application;

import com.daivin.interview.domain.Interview;
import com.daivin.interview.domain.InterviewRepository;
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
}


