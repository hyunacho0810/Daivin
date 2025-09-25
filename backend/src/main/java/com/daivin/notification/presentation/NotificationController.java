// com/daivin/notification/presentation/NotificationController.java
package com.daivin.notification.presentation;

import com.daivin.notification.application.NotificationAppService;
import com.daivin.notification.domain.Notification;
import com.daivin.notification.presentation.dto.*;
import com.daivin.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/v1/notifications")
public class NotificationController {

    private final NotificationAppService appService;

    /** 알림 목록 조회 (하드 삭제 모델 → includeCleared 없음) */
    @GetMapping
    public ListNotificationsResponse list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int pageSize = Math.min(Math.max(size, 1), 100);
        Page<Notification> result = appService.list(
                principal.getUserId(),
                PageRequest.of(Math.max(page, 0), pageSize)
        );

        List<NotificationItemResponse> items = result.getContent().stream()
                .map(n -> new NotificationItemResponse(
                        n.getId(),
                        n.getEventType(),
                        n.getInterviewId(),
                        n.getInterviewTitle(),
                        n.getStatus(),
                        n.getNotifiedAt()
                ))
                .toList();

        Map<String, Object> pageInfo = Map.of(
                "page", result.getNumber(),
                "size", result.getSize(),
                "totalPages", result.getTotalPages(),
                "totalElements", result.getTotalElements()
        );

        return new ListNotificationsResponse(items, pageInfo);
    }

    /** 단건 삭제(하드 삭제) */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteOne(@AuthenticationPrincipal UserPrincipal principal,
                          @PathVariable Long id) {
        appService.deleteOne(principal.getUserId(), id);
    }

    /** 전체 삭제(선택) */
    @DeleteMapping("/_all")
    public Map<String, Object> deleteAll(@AuthenticationPrincipal UserPrincipal principal) {
        int deleted = appService.deleteAll(principal.getUserId());
        return Map.of("deletedCount", deleted);
    }
}
