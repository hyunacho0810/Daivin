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
                try {
                    // 타임아웃 30초: 종료 체크를 위해 주기적으로 깨어남
                    String msg = queueRepository.blockingPop(QUEUE_KEY, 30);
                    if (msg == null) continue;
                    ingestService.ingest(msg);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                } catch (Exception e) {
                    log.warn("Failed to ingest analysis result: {}", e.getMessage());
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


