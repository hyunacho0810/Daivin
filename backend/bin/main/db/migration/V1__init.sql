CREATE TABLE IF NOT EXISTS form_versions_status_enum (
  value VARCHAR(32) PRIMARY KEY
);
INSERT IGNORE INTO form_versions_status_enum (value)
VALUES ('DRAFT'), ('PUBLISHED'), ('ARCHIVED');

CREATE TABLE IF NOT EXISTS form_questions_input_type_enum (
  value VARCHAR(32) PRIMARY KEY
);
INSERT IGNORE INTO form_questions_input_type_enum (value)
VALUES ('SHORT_TEXT'), ('LONG_TEXT'), ('RICH_TEXT'),
       ('NUMBER'), ('SELECT'), ('MULTI_SELECT'),
       ('DATE'), ('FILE');

CREATE TABLE IF NOT EXISTS form_submissions_status_enum (
  value VARCHAR(32) PRIMARY KEY
);
INSERT IGNORE INTO form_submissions_status_enum (value)
VALUES ('DRAFT'), ('SUBMITTED');


CREATE TABLE IF NOT EXISTS users (
    id           BIGINT PRIMARY KEY AUTO_INCREMENT,
    provider     VARCHAR(20)  NOT NULL,
    provider_id  VARCHAR(255) NOT NULL,
    email        VARCHAR(255) NOT NULL,
    name         VARCHAR(255),
    picture_url  VARCHAR(512),
    role         VARCHAR(20)  NOT NULL DEFAULT 'USER',
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_provider_provider_id (provider, provider_id),
    UNIQUE KEY uk_email (email)
);

CREATE TABLE companies (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  key_slug    VARCHAR(64)  NOT NULL,
  name        VARCHAR(128) NOT NULL,
  company_values VARCHAR(256) NOT NULL,
  description LONGTEXT     NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_companies_key (key_slug)
);

CREATE TABLE forms (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  company_id BIGINT NOT NULL,
  code       VARCHAR(64)  NOT NULL,
  title      VARCHAR(128) NOT NULL,
  is_active  TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_company_code (company_id, code),
  KEY uk_forms_company (company_id),
  CONSTRAINT fk_forms_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

CREATE TABLE form_versions (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  form_id    BIGINT NOT NULL,
  version    INT NOT NULL,
  status     VARCHAR(32) NOT NULL DEFAULT 'PUBLISHED',
  notes      VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  published_at TIMESTAMP,
  UNIQUE KEY uk_form_version (form_id, version),
  CONSTRAINT fk_form_versions_form FOREIGN KEY (form_id) REFERENCES forms(id) ON DELETE CASCADE
);

CREATE TABLE form_sections (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  form_version_id BIGINT NOT NULL,
  title           VARCHAR(128) NOT NULL,
  position        INT NOT NULL,
  UNIQUE KEY uk_sections_order (form_version_id, position),
  CONSTRAINT fk_sections_version FOREIGN KEY (form_version_id) REFERENCES form_versions(id) ON DELETE CASCADE
);

CREATE TABLE form_questions (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  form_version_id BIGINT NOT NULL,
  section_id  BIGINT NOT NULL,
  key_slug    VARCHAR(64) NOT NULL,
  label       VARCHAR(255) NOT NULL,
  placeholder VARCHAR(512),
  input_type  VARCHAR(32) NOT NULL,
  required    TINYINT(1) NOT NULL DEFAULT 0,
  max_length  INT,
  max_words   INT,
  position    INT NOT NULL,
  options_json JSON,
  extra_rules  JSON,
  UNIQUE KEY uk_questions_key (form_version_id, key_slug),
  UNIQUE KEY uk_questions_order (form_version_id, section_id, position),
  CONSTRAINT fk_questions_version FOREIGN KEY (form_version_id) REFERENCES form_versions(id) ON DELETE CASCADE,
  CONSTRAINT fk_questions_section FOREIGN KEY (section_id) REFERENCES form_sections(id) ON DELETE CASCADE
);

CREATE TABLE form_submissions (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id         BIGINT NOT NULL,
  form_version_id BIGINT NOT NULL,
  title           VARCHAR(128) NOT NULL,
  status          VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  submitted_at    TIMESTAMP,
  KEY idx_submissions_user (user_id, form_version_id),
  CONSTRAINT fk_submissions_version FOREIGN KEY (form_version_id) REFERENCES form_versions(id) ON DELETE RESTRICT,
  CONSTRAINT fk_submissions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE submission_answers (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  submission_id BIGINT NOT NULL,
  question_id   BIGINT NOT NULL,
  answer_text   LONGTEXT,
  answer_number DECIMAL(18,4),
  answer_date   DATE,
  answer_json   JSON,
  is_blank      TINYINT(1) NOT NULL DEFAULT 1,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_submission_question (submission_id, question_id),
  CONSTRAINT fk_ans_submission FOREIGN KEY (submission_id) REFERENCES form_submissions(id) ON DELETE CASCADE,
  CONSTRAINT fk_ans_question FOREIGN KEY (question_id) REFERENCES form_questions(id) ON DELETE RESTRICT
);

/* ========== Jobs (인터뷰 FK가 참조) ========== */
CREATE TABLE IF NOT EXISTS jobs (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  company_id      BIGINT NOT NULL,
  name            VARCHAR(128) NOT NULL,
  job_description LONGTEXT NOT NULL,
  KEY idx_jobs_company (company_id),
  CONSTRAINT fk_company_job FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

/* ========== Interviews ========== */
CREATE TABLE IF NOT EXISTS interviews (
  id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
  -- 외부 공유/라우팅용 불투명 식별자 (UUID v4/ULID 등 -> 바이너리 16바이트로 저장)
  session_id          BINARY(16) NOT NULL,
  user_id             BIGINT NOT NULL,
  company_id          BIGINT NOT NULL,
  job_id              BIGINT NOT NULL,
  form_submission_id  BIGINT NOT NULL,

  interview_type      INT NOT NULL DEFAULT 0,  -- 0=직무, 1=인성
  title               VARCHAR(128) NOT NULL,

  -- 면접 후 AI 분석 파이프라인 상태
  status              ENUM('UPLOADED','ANALYZING','COMPLETED','FAILED') NOT NULL DEFAULT 'UPLOADED',

  -- 초기 10문항(Seed) 준비 여부(폴링용) 0: 준비 안됨, 1: 준비됨
  seed_ready          TINYINT(1) NOT NULL DEFAULT 0,
  seed_count          INT NOT NULL DEFAULT 0,

  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uk_interviews_session_id (session_id),
  KEY idx_interviews_user_created (user_id, created_at),
  KEY idx_interviews_status (status),

  CONSTRAINT fk_iv_user       FOREIGN KEY (user_id)            REFERENCES users(id)            ON DELETE CASCADE,
  CONSTRAINT fk_iv_company    FOREIGN KEY (company_id)         REFERENCES companies(id)        ON DELETE RESTRICT,
  CONSTRAINT fk_iv_job        FOREIGN KEY (job_id)             REFERENCES jobs(id)             ON DELETE RESTRICT,
  CONSTRAINT fk_iv_submission FOREIGN KEY (form_submission_id) REFERENCES form_submissions(id) ON DELETE RESTRICT
);

/* ========== Interview Questions ========== */
CREATE TABLE IF NOT EXISTS interview_questions (
  id                   BIGINT AUTO_INCREMENT PRIMARY KEY,
  interview_id         BIGINT NOT NULL,

  origin               ENUM('SEED','FOLLOWUP') NOT NULL,
  parent_question_id   BIGINT NULL,

  position             INT NOT NULL,            -- SEED 정렬/순서
  question_text        TEXT NOT NULL,
  intent               VARCHAR(255),
  ai_metadata_json     JSON,

  asked_at             TIMESTAMP NULL,          -- 화면에 질문 제시 시각(선택)
  ended_at             TIMESTAMP NULL,          -- 질문 세션 종료 시각(선택)
  created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- 진행 상태(최소: 대기/답변완료)
  state                ENUM('PENDING','ANSWERED') NOT NULL DEFAULT 'PENDING',

  UNIQUE KEY uk_interview_question_order (interview_id, position),
  KEY idx_followup_parent (interview_id, parent_question_id),
  KEY idx_ivq_state_pos (interview_id, state, position),

  CONSTRAINT fk_iq_interview FOREIGN KEY (interview_id)       REFERENCES interviews(id)          ON DELETE CASCADE,
  CONSTRAINT fk_iq_parent    FOREIGN KEY (parent_question_id) REFERENCES interview_questions(id) ON DELETE SET NULL
);

/* ========== Question Recordings (S3 메타) ========== */
CREATE TABLE IF NOT EXISTS question_recordings (
  id                    BIGINT AUTO_INCREMENT PRIMARY KEY,
  interview_question_id BIGINT NOT NULL,
  file_key              VARCHAR(255) NULL,
  file_size             BIGINT NULL,
  content_type          VARCHAR(128) NULL,
  duration_ms           BIGINT UNSIGNED NULL,

  thumbnail_key         VARCHAR(255) NULL,
  poster_time_ms        BIGINT UNSIGNED NULL,

  created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- 질문별 1행 보장
  CONSTRAINT uk_rec_question UNIQUE (interview_question_id),

  -- S3 키 충돌 방지
  CONSTRAINT uk_recordings_key UNIQUE (file_key),
  CONSTRAINT uk_thumbnail_key  UNIQUE (thumbnail_key),

  CONSTRAINT fk_rec_question FOREIGN KEY (interview_question_id) REFERENCES interview_questions(id) ON DELETE CASCADE
);

/* ========== Interview Evaluations (세션 종합 평가, 1:1) ========== */
CREATE TABLE IF NOT EXISTS interview_evaluations (
  id                           BIGINT AUTO_INCREMENT PRIMARY KEY,
  interview_id                 BIGINT NOT NULL UNIQUE,

  -- overallAnalysis.summary / feedback
  overall_score                INT,
  overall_headline             VARCHAR(255),
  overall_feedback             TEXT,
  positive_points_json         JSON,
  negative_points_json         JSON,

  -- overallAnalysis.scores
  job_expertise_score          INT,
  job_expertise_feedback       TEXT,
  logical_thinking_score       INT,
  logical_thinking_feedback    TEXT,
  communication_skills_score   INT,
  communication_skills_feedback TEXT,

  voice_scale                  INT,
  voice_feedback               TEXT,
  behavior_scale               INT,
  behavior_feedback            TEXT,
  vocabulary_scale             INT,
  vocabulary_feedback          TEXT,

  -- overallAnalysis.interviewFlow
  flow_timeline_json           JSON,
  flow_feedback                TEXT,

  -- overallAnalysis.responseCredibility
  credibility_scale            INT,
  consistency_score            INT,
  relevance_score              INT,
  credibility_feedback         TEXT,

  -- progressAnalysis
  soft_skills_score            INT,
  soft_skills_feedback         TEXT,
  hard_skills_score            INT,
  hard_skills_feedback         TEXT,
  soft_skills_my_keywords_json JSON,
  soft_skills_required_keywords_json JSON,
  hard_skills_my_keywords_json JSON,
  hard_skills_required_keywords_json JSON,
  experience_keywords_json     JSON,
  recommended_exps_json        JSON,
  other_candidates_exps        JSON,

  created_at                   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_ieval_interview FOREIGN KEY (interview_id) REFERENCES interviews(id) ON DELETE CASCADE
);

/* ========== Question Evaluations (질문별 상세 평가) ========== */
CREATE TABLE IF NOT EXISTS question_evaluations (
  id                           BIGINT AUTO_INCREMENT PRIMARY KEY,
  interview_id                 BIGINT NOT NULL,
  interview_question_id        BIGINT NOT NULL,

  -- Snapshot
  question_text                TEXT,
  intent                       VARCHAR(255),

  -- Followups (실제 발생)
  followups_actual_json        JSON,

  -- Video Analysis
  video_voice_scale            INT,
  video_voice_headline         VARCHAR(255),
  video_voice_feedback         TEXT,

  video_behavior_scale         INT,
  video_behavior_headline      VARCHAR(255),
  video_behavior_feedback      TEXT,

  video_vocabulary_scale       INT,
  video_vocabulary_headline    VARCHAR(255),
  video_vocabulary_feedback    TEXT,

  -- Answer Evaluation
  answer_score                 INT,
  strengths_json               JSON,
  weaknesses_json              JSON,

  model_answer                 LONGTEXT,
  predicted_followups_json     JSON,

  created_at                   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uk_eval_per_question (interview_id, interview_question_id),

  CONSTRAINT fk_qeval_interview FOREIGN KEY (interview_id)          REFERENCES interviews(id)            ON DELETE CASCADE,
  CONSTRAINT fk_qeval_question  FOREIGN KEY (interview_question_id) REFERENCES interview_questions(id)   ON DELETE CASCADE
);

-- notification table
CREATE TABLE IF NOT EXISTS notifications (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id         BIGINT        NOT NULL,
  event_type      VARCHAR(64)   NOT NULL,
  interview_id    BIGINT        NULL,
  interview_title VARCHAR(255)  NULL,
  status          VARCHAR(32)   NULL,
  notified_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  KEY idx_user_created (user_id, notified_at)
);


-- 사용자별 최신순 탐색에 최적화
CREATE INDEX idx_submissions_user_updated_id
ON form_submissions (user_id, updated_at DESC, id DESC);
