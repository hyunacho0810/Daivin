// presentation/submission/dto/GetSubmissionResponse.java
package com.daivin.submission.presentation.dto;

import java.util.List;

public record GetSubmissionResponse(
        FormDto form,
        SubmissionDto submission,
        List<SectionDto> sections,
        List<QuestionWithAnswerDto> questions
) {
    public record FormDto(Long formVersionId, String formTitle) {}
    public record SubmissionDto(Long id, String status, String createdAt, String updatedAt, String submittedAt) {}
    public record SectionDto(Long id, String title, Integer position) {}
    public record QuestionWithAnswerDto(
            Long id, Long sectionId, String keySlug, String label,
            String inputType, boolean required, Integer position,
            String placeholder, String options,
            Answer answer
    ) {
        public record Answer(Boolean isBlank, String text, String number, String date, String json) {}
    }
}
