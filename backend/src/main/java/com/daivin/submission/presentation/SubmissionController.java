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

    /** 리스트 GET /v1/submissions?page=&size= */
    @GetMapping("/submissions")
    public ListSubmissionsResponse list(@RequestParam(defaultValue = "0") int page,
                                        @RequestParam(defaultValue = "20") int size,
                                        @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = currentUserId(principal);
        var pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "updatedAt"));
        var result = querySvc.listByUser(userId, pageable);
        return SubmissionMapper.toListResponse(result);
    }
}
