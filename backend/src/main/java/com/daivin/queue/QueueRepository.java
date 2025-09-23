package com.daivin.queue;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Repository;

import java.util.concurrent.TimeUnit;

@Repository
public class QueueRepository {

    private final StringRedisTemplate queueRedis;

    public QueueRepository(@Qualifier("queueRedisTemplate") StringRedisTemplate queueRedis) {
        this.queueRedis = queueRedis;
    }

    // 특정 키에서 블로킹 pop (timeout초 대기)
    public String blockingPop(String key, long timeoutSeconds) {
        return queueRedis.opsForList().rightPop(key, timeoutSeconds, TimeUnit.SECONDS);
    }

    // 특정 키로 LPUSH
    public void leftPush(String key, String payload) {
        queueRedis.opsForList().leftPush(key, payload);
    }
}
