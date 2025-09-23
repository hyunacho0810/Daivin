package com.daivin.catalog.infrastructure.query;

import com.daivin.catalog.query.CompanyQueryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class JdbcCompanyQueryRepository implements CompanyQueryRepository {

    private final JdbcTemplate jdbc;

    @Override
    public CompanyInfo getCompany(Long companyId) {
        String sql = "select id, name, description from companies where id = ?";
        return jdbc.query(sql, ps -> ps.setLong(1, companyId), rs -> {
            if (rs.next()) {
                return new CompanyInfo(
                        rs.getLong("id"),
                        rs.getString("name"),
                        rs.getString("description")
                );
            }
            throw new IllegalArgumentException("Company not found: " + companyId);
        });
    }

    @Override
    public String getCompanyValues(Long companyId) {
        String sql = "select company_values from companies where id = ?";
        return jdbc.query(sql, ps -> ps.setLong(1, companyId), rs -> {
            if (rs.next()) {
                return rs.getString("company_values");
            }
            throw new IllegalArgumentException("Company not found: " + companyId);
        });
    }
}


