-- Add EXHAUSTED status to interviews.status enum
ALTER TABLE interviews MODIFY COLUMN status ENUM('UPLOADED','ANALYZING','COMPLETED','FAILED','EXHAUSTED') NOT NULL DEFAULT 'UPLOADED';

-- Optional: index including EXHAUSTED remains valid since it's an ENUM change only

