package com.daivin.queue;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Repository;

import java.time.Duration;
import java.util.concurrent.TimeUnit;

@Repository
public class QueueRepository {

    private final StringRedisTemplate queueRedis;

    public QueueRepository(@Qualifier("queueRedisTemplate") StringRedisTemplate queueRedis) {
        this.queueRedis = queueRedis;
    }

    private String keyJobs() {
        return "queue:jobs";
    }

    // 생산자: 왼쪽 push
    public void pushJob(String payload) {
        queueRedis.opsForList().leftPush(keyJobs(), payload);
    }

    // 소비자: 블로킹 pop (timeout초 대기)
    public String blockingPop(long timeoutSeconds) {
        return queueRedis.opsForList().rightPop(keyJobs(), timeoutSeconds, TimeUnit.SECONDS);
    }

    // TTL이 필요한 큐 보조 키가 있다면…
    public void setAux(String jobId, String value, long ttlMs) {
        queueRedis.opsForValue().set("queue:aux:" + jobId, value, Duration.ofMillis(ttlMs));
    }
}
