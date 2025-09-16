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
  companyValues VARCHAR(256) NOT NULL,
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

CREATE TABLE submission_files (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  submission_id BIGINT NOT NULL,
  question_id   BIGINT NOT NULL,
  file_key      VARCHAR(255) NOT NULL,
  file_name     VARCHAR(255) NOT NULL,
  file_size     BIGINT NOT NULL,
  content_type  VARCHAR(128) NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_submission_question (submission_id, question_id),
  CONSTRAINT fk_files_submission FOREIGN KEY (submission_id) REFERENCES form_submissions(id) ON DELETE CASCADE,
  CONSTRAINT fk_files_question FOREIGN KEY (question_id) REFERENCES form_questions(id) ON DELETE RESTRICT
);

