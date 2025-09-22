package com.daivin.catalog.query;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

public interface FormQueryRepository {

    Optional<PublishedFormSummary> getPublishedFormByCompanySlug(String companySlug);

    FormView getFormView(Long formVersionId);

    Set<Long> getRequiredQuestionIds(Long formVersionId);

    /** formVersionId -> companyId 매핑을 일괄 조회 */
    Map<Long, Long> getCompanyIdsByFormVersionIds(Set<Long> formVersionIds);

    // ----- 뷰 모델들 -----
    record PublishedFormSummary(Long formId, Long formVersionId, String formTitle,
                                String companyKeySlug, String companyName) {}

    record FormView(Long formVersionId, String formTitle,
                    List<SectionView> sections, List<QuestionView> questions) {}

    record SectionView(Long id, String title, int position) {}

    record QuestionView(Long id, Long sectionId, String keySlug, String label,
                        String inputType, boolean required, Integer position,
                        String placeholder, String optionsJson) {}
}
