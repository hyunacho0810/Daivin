package com.daivin.interview.application;

import com.daivin.interview.domain.Job;
import com.daivin.interview.domain.JobRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class JobQueryService {

    private final JobRepository jobRepository;

    @Transactional(readOnly = true)
    public List<JobInfo> getJobsByCompanyId(Long companyId) {
        List<Job> jobs = jobRepository.findByCompanyId(companyId);
        return jobs.stream()
                .map(job -> new JobInfo(job.getId(), job.getName()))
                .toList();
    }

    public record JobInfo(Long id, String name) {}
}
