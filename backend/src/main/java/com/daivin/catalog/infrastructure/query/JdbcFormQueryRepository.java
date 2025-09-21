package com.daivin.catalog.infrastructure.query;

import com.daivin.catalog.query.FormQueryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.util.*;

@Repository
@RequiredArgsConstructor
public class JdbcFormQueryRepository implements FormQueryRepository {

    private final JdbcTemplate jdbc;
    private final NamedParameterJdbcTemplate namedJdbc; // ✅ 추가

    @Override
    public Optional<PublishedFormSummary> getPublishedFormByCompanySlug(String companySlug) {
        String sql = """
            select f.id as form_id, fv.id as form_version_id, f.title as form_title,
                   c.key_slug, c.name as company_name
            from forms f
            join companies c on f.company_id = c.id
            join form_versions fv on fv.form_id = f.id and fv.status = 'PUBLISHED'
            where c.key_slug = ?
            """;
        List<PublishedFormSummary> list = jdbc.query(sql, ps -> ps.setString(1, companySlug),
                (rs, i) -> new PublishedFormSummary(
                        rs.getLong("form_id"),
                        rs.getLong("form_version_id"),
                        rs.getString("form_title"),
                        rs.getString("key_slug"),
                        rs.getString("company_name")
                )
        );
        return list.stream().findFirst();
    }

    @Override
    public FormView getFormView(Long formVersionId) {
        String ssql = """
            select fs.id, fs.title, fs.position, fv.id as form_version_id, f.title as form_title
            from form_sections fs
            join form_versions fv on fs.form_version_id = fv.id
            join forms f on fv.form_id = f.id
            where fs.form_version_id = ?
            order by fs.position
            """;
        List<SectionView> sections = jdbc.query(ssql, ps -> ps.setLong(1, formVersionId),
                (rs, i) -> new SectionView(
                        rs.getLong("id"),
                        rs.getString("title"),
                        rs.getInt("position")
                )
        );

        String qsql = """
            select fq.id, fq.section_id, fq.key_slug, fq.label,
                   fq.input_type, fq.required, fq.position, fq.placeholder, fq.options_json
            from form_questions fq
            where fq.form_version_id = ?
            order by fq.section_id, fq.position
            """;
        List<QuestionView> questions = jdbc.query(qsql, ps -> ps.setLong(1, formVersionId),
                (rs, i) -> new QuestionView(
                        rs.getLong("id"),
                        rs.getLong("section_id"),
                        rs.getString("key_slug"),
                        rs.getString("label"),
                        rs.getString("input_type"),
                        rs.getBoolean("required"),
                        rs.getInt("position"),
                        rs.getString("placeholder"),
                        rs.getString("options_json")
                )
        );

        String fsql = """
            select f.title
            from form_versions fv join forms f on fv.form_id = f.id
            where fv.id = ?
            """;
        String formTitle = jdbc.queryForObject(fsql, String.class, formVersionId);

        return new FormView(formVersionId, formTitle, sections, questions);
    }

    @Override
    public Set<Long> getRequiredQuestionIds(Long formVersionId) {
        String sql = """
            select fq.id
            from form_questions fq
            where fq.form_version_id = ? and fq.required = 1
            """;
        return new HashSet<>(jdbc.query(sql, ps -> ps.setLong(1, formVersionId),
                (ResultSet rs, int i) -> rs.getLong(1)));
    }

    // ✅ 수정: NamedParameterJdbcTemplate로 IN (:ids) 처리
    @Override
    public Map<Long, Long> getCompanyIdsByFormVersionIds(Set<Long> formVersionIds) {
        if (formVersionIds == null || formVersionIds.isEmpty()) return Collections.emptyMap();

        String sql = """
            SELECT fv.id AS form_version_id, f.company_id
            FROM form_versions fv
            JOIN forms f ON f.id = fv.form_id
            WHERE fv.id IN (:ids)
        """;

        Map<String, Object> params = Map.of("ids", formVersionIds);
        Map<Long, Long> map = new HashMap<>();

        namedJdbc.query(sql, params, rs -> {
            map.put(rs.getLong("form_version_id"), rs.getLong("company_id"));
        });

        return map;
    }
}