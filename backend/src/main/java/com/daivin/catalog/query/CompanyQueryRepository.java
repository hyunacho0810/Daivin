package com.daivin.catalog.query;

public interface CompanyQueryRepository {

    CompanyInfo getCompany(Long companyId);

    /**
     * companies.company_values 컬럼 값을 그대로 반환합니다.
     * 콤마로 구분된 문자열일 수 있습니다.
     */
    String getCompanyValues(Long companyId);

    record CompanyInfo(Long id, String name, String description) {}
}


