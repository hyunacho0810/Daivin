// com/daivin/notification/application/NotificationAppService.java
package com.daivin.notification.application;

import com.daivin.notification.domain.Notification;
import com.daivin.notification.infrastructure.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class NotificationAppService {

    private final NotificationRepository repo;
    private final NotificationGateway gateway;
    private final AfterCommitRunner afterCommit;

    /** 저장만 (트랜잭션 안) */
    @Transactional
    public Notification create(Long userId, String eventType,
                               Long interviewId, String interviewTitle, String status,
                               Map<String, Object> extraPayload) {
        Notification n = new Notification();
        n.setUserId(userId);
        n.setEventType(eventType);
        n.setInterviewId(interviewId);
        n.setInterviewTitle(interviewTitle);
        n.setStatus(status);
        n.setNotifiedAt(LocalDateTime.now(ZoneId.of("Asia/Seoul")));
        return repo.save(n);
    }

    /** 전송만 (트랜잭션 밖) */
    public void push(Long userId, String eventType, Notification n, Map<String, Object> extraPayload) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("notificationId", n.getId());
        payload.put("eventType", n.getEventType());
        payload.put("interviewId", n.getInterviewId());
        payload.put("interviewTitle", n.getInterviewTitle());
        payload.put("status", n.getStatus());
        payload.put("notifiedAt", n.getNotifiedAt().toString());
        if (extraPayload != null && !extraPayload.isEmpty()) payload.putAll(extraPayload);

        // (선택) SSE event id로 notificationId 사용하면 클라 매칭/중복제거에 도움
        gateway.pushToUser(userId, eventType, payload /*, String.valueOf(n.getId())*/);
    }

    /** 저장 → 커밋 후 전송 (가장 자주 쓰는 편의 메서드) */
    @Transactional
    public Notification createAndPushAfterCommit(Long userId, String eventType,
                                                 Long interviewId, String interviewTitle, String status,
                                                 Map<String, Object> extraPayload) {
        Notification n = create(userId, eventType, interviewId, interviewTitle, status, extraPayload);
        afterCommit.run(() -> push(userId, eventType, n, extraPayload));
        return n;
    }

    @Transactional(readOnly = true)
    public Page<Notification> list(Long userId, Pageable pageable) {
        return repo.findByUserIdOrderByNotifiedAtDesc(userId, pageable);
    }

    @Transactional
    public void deleteOne(Long userId, Long notificationId) {
        int affected = repo.deleteByIdAndUserId(notificationId, userId);
        if (affected == 0) {
            throw new IllegalArgumentException("Notification not found");
        }
    }

    @Transactional
    public int deleteAll(Long userId) {
        return repo.deleteAllByUserId(userId);
    }
}
