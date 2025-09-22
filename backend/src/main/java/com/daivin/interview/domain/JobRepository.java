package com.daivin.interview.domain;

import java.util.List;

/**
 * 도메인 포트: Job 저장소
 */
public interface JobRepository {
    List<Job> findByCompanyId(Long companyId);
}
