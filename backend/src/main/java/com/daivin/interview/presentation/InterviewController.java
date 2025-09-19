package com.daivin.interview.presentation;

import com.daivin.interview.application.InterviewCommandService;
import com.daivin.interview.application.InterviewQueryService;
import com.daivin.interview.application.InterviewJoinService;
import com.daivin.interview.application.InterviewQuestionService;
import com.daivin.interview.domain.QuestionOrigin;
import com.daivin.interview.presentation.dto.NextQuestionResponse;
import com.daivin.interview.presentation.dto.CreateInterviewRequest;
import com.daivin.interview.presentation.dto.CreateInterviewResponse;
import com.daivin.interview.presentation.dto.GetInterviewMetaResponse;
import com.daivin.security.UserPrincipal;
import com.daivin.interview.presentation.dto.SeedReadyResponse;
import com.daivin.interview.presentation.dto.JoinTokenResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;
import java.util.UUID;

@RestController
@RequestMapping("/v1")
public class InterviewController {

    private final InterviewCommandService commandService;
    private final InterviewQueryService queryService;
    private final InterviewJoinService joinService;
    private final InterviewQuestionService questionService;

    public InterviewController(InterviewCommandService commandService, InterviewQueryService queryService, InterviewJoinService joinService, InterviewQuestionService questionService) {
        this.commandService = commandService;
        this.queryService = queryService;
        this.joinService = joinService;
        this.questionService = questionService;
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

        var interview = commandService.create(
                userId,
                req.companyId(),
                req.jobId(),
                req.formSubmissionId(),
                type,
                req.title()
        );

        String sid = uuidToUrlSafe(interview.getSessionId());
        var body = new CreateInterviewResponse(sid, interview.getId(), interview.getStatus().name(), interview.isSeedReady());

        String location = "/v1/interviews/" + sid;
        HttpHeaders headers = new HttpHeaders();
        headers.add(HttpHeaders.LOCATION, location);
        return new ResponseEntity<>(body, headers, HttpStatus.CREATED);
    }

    /**
     * ② WS 임시토큰 발급
     * POST /v1/interviews/{sid}/join
     * 성공: 200 { wsUrl, wsToken }
     * 권한 불일치 -> 404/403, 진행 불가 -> 409
     */
    @PostMapping("/interviews/{sid}/join")
    public ResponseEntity<JoinTokenResponse> join(
            @PathVariable("sid") String sid,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UUID sessionId = UUID.fromString(sid);
        Long userId = principal.getUserId();

        var token = joinService.issueJoinToken(sessionId, userId);
        return ResponseEntity.ok(new JoinTokenResponse(token.wsUrl(), token.wsToken()));
    }

    /**
     * 단건 메타 조회(상태 확인)
     * GET /v1/interviews/{sid}
     * 성공: 200 { sid, title, seed_ready, seed_count, status }
     * ETag 지원 (간단 해시)
     */
    @GetMapping("/interviews/{sid}")
    public ResponseEntity<GetInterviewMetaResponse> getMeta(
            @PathVariable("sid") String sid,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch
    ) {
        UUID sessionId = UUID.fromString(sid);
        Long userId = principal.getUserId();

        var meta = queryService.getMetaBySessionId(sessionId, userId);
        var i = meta.interview();
        var body = new GetInterviewMetaResponse(
                sid,
                i.getTitle(),
                i.isSeedReady(),
                i.getSeedCount(),
                i.getStatus().name()
        );

        String etag = generateEtag(i.getUpdatedAt() == null ? "" : i.getUpdatedAt().toString(), i.getStatus().name(), i.isSeedReady());
        if (ifNoneMatch != null && ifNoneMatch.equals(etag)) {
            return ResponseEntity.status(HttpStatus.NOT_MODIFIED).eTag(etag).build();
        }
        return ResponseEntity.ok().eTag(etag).body(body);
    }

    private static String uuidToUrlSafe(UUID uuid) {
        return uuid.toString();
    }

    private static String generateEtag(String updatedAt, String status, boolean seedReady) {
        String input = updatedAt + ":" + status + ":" + seedReady;
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return '"' + Base64.getUrlEncoder().withoutPadding().encodeToString(digest) + '"';
        } catch (NoSuchAlgorithmException e) {
            return '"' + Integer.toHexString(input.hashCode()) + '"';
        }
    }

    /**
     * ③ 질문 준비 폴링(Seed)
     * GET /v1/interviews/{sid}/questions/seed
     * 204 (아직) / 200 { seed_ready, seed_count }
     */
    @GetMapping("/interviews/{sid}/questions/seed")
    public ResponseEntity<?> checkSeedReady(
            @PathVariable("sid") String sid,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UUID sessionId = UUID.fromString(sid);
        Long userId = principal.getUserId();

        var meta = queryService.getMetaBySessionId(sessionId, userId);
        var i = meta.interview();
        if (!i.isSeedReady()) {
            return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
        }
        return ResponseEntity.ok(new SeedReadyResponse(true, i.getSeedCount()));
    }

    /**
     * ④ 질문 “다음 한 문제” 받기
     * GET /v1/interviews/{sid}/questions/next?origin=SEED
     * 200 { questionId, position, text } / 204
     */
    @GetMapping("/interviews/{sid}/questions/next")
    public ResponseEntity<?> nextQuestion(
            @PathVariable("sid") String sid,
            @RequestParam(name = "origin", defaultValue = "SEED") String origin,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UUID sessionId = UUID.fromString(sid);
        Long userId = principal.getUserId();
        QuestionOrigin og = "FOLLOWUP".equalsIgnoreCase(origin) ? QuestionOrigin.FOLLOWUP : QuestionOrigin.SEED;

        var opt = questionService.getNextQuestion(sessionId, userId, og);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
        }
        var q = opt.get();
        return ResponseEntity.ok(new NextQuestionResponse(q.getId(), q.getPosition(), q.getQuestionText()));
    }

    /**
     * 질문을 “답변 완료”로 마킹
     * POST /v1/interviews/{sid}/questions/{questionId}/answer
     * 204
     */
    @PostMapping("/interviews/{sid}/questions/{questionId}/answer")
    public ResponseEntity<?> markAnswered(
            @PathVariable("sid") String sid,
            @PathVariable("questionId") Long questionId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UUID sessionId = UUID.fromString(sid);
        Long userId = principal.getUserId();
        questionService.markAnswered(sessionId, userId, questionId);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}

