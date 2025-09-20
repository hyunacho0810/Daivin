// presentation/submission/SubmissionMapper.java
package com.daivin.submission.presentation;

import com.daivin.catalog.query.FormQueryRepository;
import com.daivin.submission.application.SubmissionCommandService;
import com.daivin.submission.domain.Submission;
import com.daivin.submission.domain.SubmissionAnswer;
import com.daivin.submission.presentation.dto.*;
import org.springframework.data.domain.Page;

import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

public class SubmissionMapper {

    private static final DateTimeFormatter ISO = DateTimeFormatter.ISO_OFFSET_DATE_TIME;

    // POST /forms/{companySlug}
    public static CreateSubmissionResponse toCreateResponse(
            String companySlug,
            FormQueryRepository.FormView formView,
            Submission sub
    ) {
        var company = new CreateSubmissionResponse.CompanyDto(companySlug, null); // company name을 넣고 싶으면 FormSummary에서 받도록 확장
        var form = new CreateSubmissionResponse.FormDto(formView.formVersionId(), formView.formTitle());
        var submission = new CreateSubmissionResponse.SubmissionDto(sub.getId(),
                sub.getCreatedAt() == null ? null : sub.getCreatedAt().toString());

        var sections = formView.sections().stream()
                .map(s -> new CreateSubmissionResponse.SectionDto(s.id(), s.title(), s.position()))
                .toList();

        var questions = formView.questions().stream()
                .map(q -> new CreateSubmissionResponse.QuestionDto(
                        q.id(), q.sectionId(), q.keySlug(), q.label(),
                        q.inputType(), q.required(), q.position(),
                        q.placeholder(), q.optionsJson()))
                .toList();

        return new CreateSubmissionResponse(company, form, submission, sections, questions, List.of());
    }

    // PUT /submissions/{id}/draft  (req -> AnswerUpsert)
    public static SubmissionCommandService.AnswerUpsert toAnswerUpsert(SaveDraftRequest.AnswerItem i) {
        return new SubmissionCommandService.AnswerUpsert(
                i.questionId(), i.text(), i.number(), i.date(), i.json()
        );
    }

    // draft 저장 결과
    public static SaveDraftResponse toSaveDraftResponse(Submission sub) {
        var results = sub.getAnswers().stream()
                .map(a -> new SaveDraftResponse.ResultItem(a.getQuestionId(), a.isBlank()))
                .toList();
        return new SaveDraftResponse(sub.getId(), results);
    }

    // PUT submit 응답
    public static SubmitResponse toSubmitResponse(Submission sub) {
        return new SubmitResponse(
                sub.getId(),
                sub.getStatus().name(),
                sub.getSubmittedAt() == null ? null : sub.getSubmittedAt().toString()
        );
    }

    // GET one 응답
    public static GetSubmissionResponse toGetResponse(FormQueryRepository.FormView formView, Submission sub) {
        var form = new GetSubmissionResponse.FormDto(formView.formVersionId(), formView.formTitle());
        var submission = new GetSubmissionResponse.SubmissionDto(
                sub.getId(),
                sub.getStatus().name(),
                optStr(sub.getCreatedAt()),
                optStr(sub.getUpdatedAt()),
                optStr(sub.getSubmittedAt())
        );

        var sectionDtos = formView.sections().stream()
                .map(s -> new GetSubmissionResponse.SectionDto(s.id(), s.title(), s.position()))
                .toList();

        // answers를 questionId -> answer 맵으로
        Map<Long, SubmissionAnswer> ansMap = sub.getAnswers().stream()
                .collect(Collectors.toMap(SubmissionAnswer::getQuestionId, a -> a, (a,b) -> a));

        var questionDtos = formView.questions().stream()
                .map(q -> {
                    var a = ansMap.get(q.id());
                    var answer = new GetSubmissionResponse.QuestionWithAnswerDto.Answer(
                            a == null ? true : a.isBlank(),
                            a == null ? null : a.getAnswerText(),
                            a == null ? null : (a.getAnswerNumber() == null ? null : a.getAnswerNumber().toPlainString()),
                            a == null ? null : (a.getAnswerDate() == null ? null : a.getAnswerDate().toString()),
                            a == null ? null : a.getAnswerJson()
                    );
                    return new GetSubmissionResponse.QuestionWithAnswerDto(
                            q.id(), q.sectionId(), q.keySlug(), q.label(),
                            q.inputType(), q.required(), q.position(),
                            q.placeholder(), q.optionsJson(),
                            answer
                    );
                }).toList();

        return new GetSubmissionResponse(form, submission, sectionDtos, questionDtos);
    }

    // 리스트 응답
    public static ListSubmissionsResponse toListResponse(
            Page<Submission> page,
            Map<Long, Long> fvToCompany
    ) {
        var items = page.getContent().stream()
                .map(s -> new ListSubmissionsResponse.Item(
                        s.getId(), s.getTitle(), s.getStatus().name(),
                        optStr(s.getUpdatedAt()),
                        fvToCompany.get(s.getFormVersionId())
                )).toList();

        return new ListSubmissionsResponse(
                page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages(),
                items
        );
    }

    private static String optStr(Object t) {
        return (t == null) ? null : t.toString();
    }
}
