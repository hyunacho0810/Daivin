package com.daivin.notification.application;

import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Component
public class AfterCommitRunner {

    public void run(Runnable task) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            task.run(); // ★ DB 커밋 성공 이후에만 실행
                        }
                    }
            );
        } else {
            // 트랜잭션이 없는 컨텍스트라면 즉시 실행
            task.run();
        }
    }
}
