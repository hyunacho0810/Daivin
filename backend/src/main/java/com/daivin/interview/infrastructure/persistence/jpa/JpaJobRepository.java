package com.daivin.interview.infrastructure.persistence.jpa;

import com.daivin.interview.domain.Job;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface JpaJobRepository extends JpaRepository<Job, Long> {
    List<Job> findByCompanyId(Long companyId);
}
