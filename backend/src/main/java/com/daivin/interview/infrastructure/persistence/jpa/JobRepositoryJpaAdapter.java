package com.daivin.interview.infrastructure.persistence.jpa;

import com.daivin.interview.domain.Job;
import com.daivin.interview.domain.JobRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class JobRepositoryJpaAdapter implements JobRepository {

    private final JpaJobRepository jpaJobRepository;

    public JobRepositoryJpaAdapter(JpaJobRepository jpaJobRepository) {
        this.jpaJobRepository = jpaJobRepository;
    }

    @Override
    public List<Job> findByCompanyId(Long companyId) {
        return jpaJobRepository.findByCompanyId(companyId);
    }
}
