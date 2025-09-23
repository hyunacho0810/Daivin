package com.daivin.interview.application;

import com.daivin.file.application.RecordingAppService;
import com.daivin.interview.domain.*;
import com.daivin.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class InterviewAnswerService {

    private final InterviewRepository interviewRepository;
    private final InterviewQuestionRepository questionRepository;
    private final RecordingAppService recordingAppService;

    @Transactional
    public void submitAnswer(java.util.UUID sessionId,
                             Long userId,
                             String questionText,
                             MultipartFile video,
                             Integer position,
                             QuestionOrigin origin,
                             Long parentQuestionId) {
        Interview interview = interviewRepository.findBySessionId(sessionId)
                .orElseThrow(() -> new NotFoundException("Interview not found"));
        if (!interview.getUserId().equals(userId)) {
            throw new NotFoundException("Interview not found");
        }

        // 면접이 종료되었거나 분석 중/완료 상태면 업로드/질문 저장을 무시
        if (interview.getStatus() != InterviewStatus.UPLOADED) {
            return;
        }

        // 1) 질문 저장 (스냅샷)
        Integer pos = position;
        if (pos == null) {
            Integer maxPos = questionRepository.findMaxPositionByInterviewId(interview.getId());
            pos = (maxPos == null) ? 1 : maxPos + 1;
        }
        InterviewQuestion q = InterviewQuestion.create(
                interview.getId(),
                origin == null ? QuestionOrigin.FOLLOWUP : origin,
                parentQuestionId,
                pos,
                questionText
        );
        q = questionRepository.save(q);

        // 2) 레코딩 메타 저장(파일키만) - 로컬 임시 저장을 통해 duration 추출
        if (video != null && !video.isEmpty()) {
            recordingAppService.uploadRecording(interview.getId(), q.getId(), video);
        }
    }
}


