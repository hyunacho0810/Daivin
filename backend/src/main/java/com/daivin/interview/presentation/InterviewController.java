package com.daivin.interview.presentation;

import com.daivin.interview.application.InterviewCommandService;
import com.daivin.interview.application.InterviewSeedService;
import com.daivin.interview.application.InterviewAnswerService;
import com.daivin.interview.application.InterviewListService;
import com.daivin.interview.application.InterviewAnalysisService;
import com.daivin.interview.application.InterviewEvaluationQueryService;
import com.daivin.interview.presentation.dto.InterviewEvaluationResponse;
import com.daivin.interview.domain.QuestionOrigin;
import com.daivin.interview.presentation.dto.CreateInterviewRequest;
import com.daivin.interview.presentation.dto.CreateInterviewResponse;
import com.daivin.interview.presentation.dto.InterviewListItemResponse;
import com.daivin.security.UserPrincipal;
import com.daivin.user.domain.Role;

import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/v1")
public class InterviewController {

    private final InterviewCommandService commandService;
    private final InterviewSeedService seedService;
    private final InterviewAnswerService answerService;
    private final InterviewListService listService;
    private final InterviewAnalysisService analysisService;
    private final InterviewEvaluationQueryService evaluationQueryService;

    public InterviewController(InterviewCommandService commandService, InterviewSeedService seedService, InterviewAnswerService answerService, InterviewListService listService, InterviewAnalysisService analysisService, InterviewEvaluationQueryService evaluationQueryService) {
        this.commandService = commandService;
        this.seedService = seedService;
        this.answerService = answerService;
        this.listService = listService;
        this.analysisService = analysisService;
        this.evaluationQueryService = evaluationQueryService;
    }

    /**
     * ① 면접 설정 제출(생성)
     * POST /v1/interviews
     * 성공: 201 { sid, id, status, seed_ready:false } + Location: /v1/interviews/{sid}
     * 주의: FastAPI 트리거는 제외
     */
    @PostMapping("/interviews")
    public ResponseEntity<CreateInterviewResponse> create(
            @Valid @RequestBody CreateInterviewRequest req,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = principal.getUserId();
        int type = req.interviewType() == null ? 0 : req.interviewType();
        type = principal.getRole() == Role.ADMIN ? 2 : type; //시연용 분기 추가. 실제 운영시 주석처리
        log.info("################ interview type: {}", type);

        var interview = commandService.create(
                userId,
                req.companyId(),
                req.jobId(),
                req.formSubmissionId(),
                type,
                req.title()
        );

        var fastApiResp = seedService.requestSeedQuestions(
                req.companyId(),
                req.jobId(),
                req.formSubmissionId(),
                type
        );

        String sid = uuidToUrlSafe(interview.getSessionId());
        var body = new CreateInterviewResponse(
                sid,
                interview.getId(),
                interview.getTitle(),
                fastApiResp == null ? null : fastApiResp.sessionToken(),
                fastApiResp == null ? null : fastApiResp.wsUrl()
        );

        return new ResponseEntity<>(body, HttpStatus.CREATED);
    }

    private static String uuidToUrlSafe(java.util.UUID uuid) {
        return uuid.toString();
    }

    @PostMapping(value = "/interviews/{sid}/answers", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> submitAnswer(
            @PathVariable("sid") String sid,
            @RequestParam("question_text") String questionText,
            @RequestPart(value = "video", required = false) org.springframework.web.multipart.MultipartFile video,
            @RequestParam(value = "position", required = false) Integer position,
            @RequestParam(value = "origin", required = false, defaultValue = "SEED") String origin,
            @RequestParam(value = "parent_question_id", required = false) Long parentQuestionId,
            @AuthenticationPrincipal com.daivin.security.UserPrincipal principal
    ) {
        java.util.UUID sessionId = java.util.UUID.fromString(sid);
        Long userId = principal.getUserId();
        QuestionOrigin og = "SEED".equalsIgnoreCase(origin) ? QuestionOrigin.SEED : QuestionOrigin.FOLLOWUP;
        answerService.submitAnswer(sessionId, userId, questionText, video, position, og, parentQuestionId);
        return ResponseEntity.status(org.springframework.http.HttpStatus.CREATED).build();
    }

    @GetMapping("/interviews")
    public ResponseEntity<java.util.List<InterviewListItemResponse>> list(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = principal.getUserId();
        var items = listService.listForUser(userId);
        return ResponseEntity.ok(items);
    }

    /**
     * ④ 면접 종료 → FastAPI 종합 분석 트리거
     * POST /v1/interviews/{sid}/analyze
     * 반환: { task_id: "..." }
     */
    @PostMapping("/interviews/{sid}/analyze")
    public ResponseEntity<java.util.Map<String, Object>> analyze(
            @PathVariable("sid") String sid,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        java.util.UUID sessionId = java.util.UUID.fromString(sid);
        Long userId = principal.getUserId();
        var result = analysisService.triggerAnalyze(sessionId, userId);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/interviews/{id}/analysis")
    public ResponseEntity<InterviewEvaluationResponse> getAnalysis(
            @PathVariable("id") Long interviewId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = principal.getUserId();
        var body = evaluationQueryService.getEvaluation(interviewId, userId);
        return ResponseEntity.ok(body);
    }

    /**
     * 인터뷰 삭제
     * DELETE /v1/interviews/{id}
     * 본인 소유 검증 후 삭제, 성공 시 204 No Content
     */
    @DeleteMapping("/interviews/{id}")
    public ResponseEntity<Void> deleteInterview(
            @PathVariable("id") Long interviewId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long userId = principal.getUserId();
        commandService.delete(interviewId, userId);
        return ResponseEntity.noContent().build();
    }
}

