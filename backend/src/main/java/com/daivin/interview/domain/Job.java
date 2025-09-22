package com.daivin.interview.domain;

import jakarta.persistence.*;
import java.util.Objects;

@Entity
@Table(name = "jobs",
        indexes = {
                @Index(name = "idx_jobs_company", columnList = "company_id")
        }
)
public class Job {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "company_id", nullable = false)
    private Long companyId;

    @Column(name = "name", nullable = false, length = 128)
    private String name;

    @Column(name = "job_description", columnDefinition = "LONGTEXT", nullable = false)
    private String jobDescription;

    protected Job() { /* JPA */ }

    private Job(Long companyId, String name, String jobDescription) {
        this.companyId = Objects.requireNonNull(companyId);
        this.name = Objects.requireNonNull(name);
        this.jobDescription = Objects.requireNonNull(jobDescription);
    }

    public static Job create(Long companyId, String name, String jobDescription) {
        return new Job(companyId, name, jobDescription);
    }

    public Long getId() { return id; }
    public Long getCompanyId() { return companyId; }
    public String getName() { return name; }
    public String getJobDescription() { return jobDescription; }
}
