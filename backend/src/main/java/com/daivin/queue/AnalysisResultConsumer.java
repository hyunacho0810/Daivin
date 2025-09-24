package com.daivin.queue;

import com.daivin.interview.application.InterviewEvaluationIngestService;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
@RequiredArgsConstructor
public class AnalysisResultConsumer {

    private static final Logger log = LoggerFactory.getLogger(AnalysisResultConsumer.class);
    private static final String QUEUE_KEY = "interview_analysis_queue";

    private final QueueRepository queueRepository;
    private final InterviewEvaluationIngestService ingestService;

    private final ExecutorService executor = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "redis-analysis-consumer");
        t.setDaemon(true);
        return t;
    });
    private volatile boolean running = true;

    @PostConstruct
    void start() {
        executor.submit(() -> {
            log.info("AnalysisResultConsumer started; blocking on Redis list: {}", QUEUE_KEY);
            while (running && !Thread.currentThread().isInterrupted()) {
                String msg = null;
                try {
                    // 타임아웃 30초: 종료 체크를 위해 주기적으로 깨어남
                    msg = queueRepository.blockingPop(QUEUE_KEY, 30);
                    if (msg == null) continue;
                    ingestService.ingest(msg);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                } catch (Exception e) {
                    log.warn("Failed to ingest analysis result: {}", e.getMessage());
                    try {
                        // 실패 시 인터뷰 상태 FAILED 및 재시도 메타 업데이트
                        // (ingestService가 messageJson에서 interviewId를 파싱해 처리)
                        // 주기적 재시도 스케줄러가 이후 선별
                        // 메시지를 잃지 않고 별도 DLQ가 필요하다면 추후 확장
                        // 여기서는 상태만 갱신
                        if (msg != null) {
                            ingestService.markFailed(msg, e.getMessage());
                        }
                    } catch (Exception ignore) {
                        // 상태 갱신 실패는 로그만 남김
                        log.warn("Also failed to mark interview as FAILED: {}", ignore.getMessage());
                    }
                }
            }
            log.info("AnalysisResultConsumer stopped");
        });
    }

    @PreDestroy
    void stop() {
        running = false;
        executor.shutdownNow();
    }
}


