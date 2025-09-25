package com.daivin.notification.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

@Configuration
@EnableScheduling
public class NotificationConfig {
    // HeartbeatScheduler가 @Scheduled 메서드를 돌릴 수 있게 스케줄링 활성화
}
