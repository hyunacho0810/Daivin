package com.daivin.catalog.query;

public interface CompanyQueryRepository {

    CompanyInfo getCompany(Long companyId);

    record CompanyInfo(Long id, String name, String description) {}
}


