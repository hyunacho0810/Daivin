-- 면접 분석 재시도 작업을 위한 컬럼과 인덱스 추가
ALTER TABLE interviews
  ADD COLUMN analysis_retry_count INT NOT NULL DEFAULT 0 AFTER status,
  ADD COLUMN analysis_last_error TEXT NULL AFTER analysis_retry_count,
  ADD COLUMN analysis_next_retry_at TIMESTAMP NULL AFTER analysis_last_error;

-- Composite index to speed up scheduler selection
CREATE INDEX idx_interviews_retry ON interviews (status, analysis_retry_count, analysis_next_retry_at);


