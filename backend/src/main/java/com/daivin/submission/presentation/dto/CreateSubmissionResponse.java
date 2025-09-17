// presentation/submission/dto/CreateSubmissionResponse.java
package com.daivin.submission.presentation.dto;

import java.time.OffsetDateTime;
import java.util.List;

public record CreateSubmissionResponse(
        CompanyDto company,
        FormDto form,
        SubmissionDto submission,
        List<SectionDto> sections,
        List<QuestionDto> questions,
        List<AnswerDto> answers // 초기에는 빈 배열
) {
    public record CompanyDto(String keySlug, String name) {}
    public record FormDto(Long id, String title) {}
    public record SubmissionDto(Long id, String createdAt) {}
    public record SectionDto(Long id, String title, Integer position) {}
    public record QuestionDto(Long id, Long sectionId, String keySlug, String label,
                              String inputType, boolean required, Integer position,
                              String placeholder, String options) {}
    public record AnswerDto(Long questionId, Boolean isBlank,
                            String text, String number, String date, String json) {}
}
