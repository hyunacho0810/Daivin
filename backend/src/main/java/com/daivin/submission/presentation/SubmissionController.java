// presentation/submission/SubmissionController.java
package com.daivin.submission.presentation;

import com.daivin.catalog.query.FormQueryRepository;
import com.daivin.submission.application.SubmissionCommandService;
import com.daivin.submission.application.SubmissionQueryService;
import com.daivin.submission.domain.Submission;
import com.daivin.submission.presentation.dto.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.daivin.security.UserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/v1")
public class SubmissionController {

    private final SubmissionCommandService commandSvc;
    private final SubmissionQueryService querySvc;

    // --- 유틸: 데모용 현재 사용자 ID 추출 (실서비스에선 SecurityContext 사용) ---
    private Long currentUserId(UserPrincipal principal) {
        return principal.getUserId();
    }

    /** form 생성(=초안 생성) POST /v1/forms/{companySlug} */
    @PostMapping("/forms/{companySlug}")
    @ResponseStatus(HttpStatus.CREATED)
    public CreateSubmissionResponse create(@PathVariable String companySlug, @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = currentUserId(principal);
        Submission sub = commandSvc.createDraftByCompany(userId, companySlug);

        // form 메타(섹션/문항 포함) 조회해서 Response 조립
        FormQueryRepository.FormView formView = querySvc.getFormView(sub.getFormVersionId());
        return SubmissionMapper.toCreateResponse(companySlug, formView, sub);
    }

    /** 임시 저장 PUT /v1/submissions/{submissionId}/draft */
    @PutMapping("/submissions/{submissionId}/draft")
    public SaveDraftResponse saveDraft(@PathVariable Long submissionId,
                                       @RequestBody SaveDraftRequest req,
                                       @AuthenticationPrincipal UserPrincipal principal) {
        // 권한 체크 필요 시: submission.userId == currentUserId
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

    @GetMapping("/submissions")
    public Map<String, Object> listWithCursor(@RequestParam(required = false) Integer size,
                                              @RequestParam(required = false, name = "after") String after,
                                              @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = currentUserId(principal);
        var page = querySvc.listByUserWithCursor(userId, size, after);

        var items = page.items().stream()
                .map(s -> new com.daivin.submission.presentation.dto.ListSubmissionsResponse.Item(
                        s.getId(), s.getTitle(), s.getStatus().name(),
                        s.getUpdatedAt() == null ? null : s.getUpdatedAt().toString()
                )).toList();

        // ⚠️ Map.of 금지: null 값 있을 수 있음
        Map<String, Object> pageInfo = new java.util.LinkedHashMap<>();
        pageInfo.put("size", (size == null ? 20 : size));
        pageInfo.put("hasNext", page.hasNext());
        if (page.nextCursor() != null) {        // nextCursor가 null이면 넣지 않음(또는 빈 문자열로 대체)
            pageInfo.put("nextCursor", page.nextCursor());
        }

        Map<String, Object> body = new java.util.LinkedHashMap<>();
        body.put("items", items);
        body.put("pageInfo", pageInfo);
        return body;
    }


}
