package com.daivin.submission.presentation;

import com.daivin.catalog.query.FormQueryRepository;
import com.daivin.submission.application.SubmissionCommandService;
import com.daivin.submission.application.SubmissionQueryService;
import com.daivin.submission.domain.Submission;
import com.daivin.submission.presentation.dto.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.daivin.security.UserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequiredArgsConstructor
@RequestMapping("/v1")
public class SubmissionController {

    private final SubmissionCommandService commandSvc;
    private final SubmissionQueryService querySvc;

    private Long currentUserId(UserPrincipal principal) {
        return principal.getUserId();
    }

    /** form 생성(=초안 생성) POST /v1/forms/{companySlug} */
    @PostMapping("/forms/{companySlug}")
    @ResponseStatus(HttpStatus.CREATED)
    public CreateSubmissionResponse create(@PathVariable String companySlug, @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = currentUserId(principal);
        var sub = commandSvc.createDraftByCompany(userId, companySlug);

        FormQueryRepository.FormView formView = querySvc.getFormView(sub.getFormVersionId());
        return SubmissionMapper.toCreateResponse(companySlug, formView, sub);
    }

    /** 임시 저장 PUT /v1/submissions/{submissionId}/draft */
    @PutMapping("/submissions/{submissionId}/draft")
    public SaveDraftResponse saveDraft(@PathVariable Long submissionId,
                                       @RequestBody SaveDraftRequest req,
                                       @AuthenticationPrincipal UserPrincipal principal) {
        var updated = commandSvc.saveDraft(submissionId,
                req.answers().stream().map(SubmissionMapper::toAnswerUpsert).toList());
        return SubmissionMapper.toSaveDraftResponse(updated);
    }

    /** 제출 PUT /v1/submissions/{submissionId}/submit */
    @PutMapping("/submissions/{submissionId}/submit")
    public SubmitResponse submit(@PathVariable Long submissionId,
                                 @RequestBody(required = false) SaveDraftRequest req,
                                 @AuthenticationPrincipal UserPrincipal principal) {
        var sub = (req != null && req.answers() != null && !req.answers().isEmpty())
                ? commandSvc.saveDraftAndSubmit(
                submissionId,
                req.answers().stream().map(SubmissionMapper::toAnswerUpsert).toList()
        )
                : commandSvc.submit(submissionId);

        return SubmissionMapper.toSubmitResponse(sub);
    }

    /** 단건 조회 GET /v1/submissions/{submissionId} */
    @GetMapping("/submissions/{submissionId}")
    public GetSubmissionResponse getOne(@PathVariable Long submissionId) {
        var sub = querySvc.getOne(submissionId, true);
        var formView = querySvc.getFormView(sub.getFormVersionId());
        return SubmissionMapper.toGetResponse(formView, sub);
    }

    /** 삭제 DELETE /v1/submissions/{submissionId} */
    @DeleteMapping("/submissions/{submissionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long submissionId, @AuthenticationPrincipal UserPrincipal principal) {
        commandSvc.delete(submissionId);
    }

    // after/size 모두 required=false
    @GetMapping("/submissions")
    public Map<String, Object> listWithCursor(
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false, name = "after") String after,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        final int pageSize = (size == null || size <= 0) ? 20 : size;

        Long userId = currentUserId(principal);
        var page = querySvc.listByUserWithCursor(userId, pageSize, after);

        // 1) formVersionId 모으기
        Set<Long> fvIds = page.items().stream()
                .map(Submission::getFormVersionId)
                .collect(Collectors.toSet());

        // 2) fvId -> companyId 매핑 조회
        Map<Long, Long> fvToCompany = querySvc.getCompanyIdMapByFormVersionIds(fvIds);

        // 3) items에 companyId 포함
        var items = page.items().stream()
                .map(s -> new com.daivin.submission.presentation.dto.ListSubmissionsResponse.Item(
                        s.getId(),
                        s.getTitle(),
                        s.getStatus().name(),
                        s.getUpdatedAt() == null ? null : s.getUpdatedAt().toString(),
                        fvToCompany.get(s.getFormVersionId()) // ✅ companyId 추가
                ))
                .toList();

        Map<String, Object> pageInfo = new java.util.LinkedHashMap<>();
        pageInfo.put("size", pageSize);
        pageInfo.put("hasNext", page.hasNext());
        if (page.nextCursor() != null && !page.nextCursor().isBlank()) {
            pageInfo.put("nextCursor", page.nextCursor());
        }

        Map<String, Object> body = new java.util.LinkedHashMap<>();
        body.put("items", items);
        body.put("pageInfo", pageInfo);
        return body;
    }
}