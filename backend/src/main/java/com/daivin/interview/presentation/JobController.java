package com.daivin.interview.presentation;

import com.daivin.interview.application.JobQueryService;
import com.daivin.interview.presentation.dto.JobResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1")
public class JobController {

    private final JobQueryService jobQueryService;

    public JobController(JobQueryService jobQueryService) {
        this.jobQueryService = jobQueryService;
    }

    /**
     * 회사 ID로 해당 회사의 모든 Job 목록 조회
     * GET /v1/jobs?companyId={companyId}
     * 성공: 200 [{ id, name }, ...]
     */
    @GetMapping("/jobs")
    public ResponseEntity<List<JobResponse>> getJobsByCompanyId(
            @RequestParam("companyId") Long companyId
    ) {
        List<JobQueryService.JobInfo> jobInfos = jobQueryService.getJobsByCompanyId(companyId);
        List<JobResponse> responses = jobInfos.stream()
                .map(jobInfo -> new JobResponse(jobInfo.id(), jobInfo.name()))
                .toList();
        
        return ResponseEntity.ok(responses);
    }
}
