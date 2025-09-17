/* ===================== 초기 데이터 시드 ===================== */
-- companies
INSERT INTO companies (key_slug, name, companyValues, description)
VALUES
  ('samsung', '삼성전자', '열정, 창의혁신, 도덕성', '삼성전자 DX부문은 인재와 기술을 바탕으로 최고의 제품·서비스로 인류 사회에 공헌하며 글로벌 No.1 IT기업을 지향합니다. 주요 사업은 ▲영상 디스플레이 솔루션 ▲AI·SmartThings 기반 디지털 가전 ▲글로벌 선도 모바일 경험 ▲AI·가상화 네트워크 솔루션 ▲의료기기 진단 신뢰성 향상입니다. 인재상은 열정·창의혁신·도덕성을 갖춘 인재입니다.'),
  ('lg-cns', 'LG CNS', '전문성, 혁신, 자율과 책임, 성장, 협업, 존중', 'LG CNS는 좋은 기업이야 정말 하하하.');

-- forms (회사당 1개)
INSERT INTO forms (company_id, code, title)
SELECT id, 'JOB_APP', CONCAT(name, ' 자기소개서') FROM companies;

-- form_versions (각 폼 v1 기본)
INSERT INTO form_versions (form_id, version, status)
SELECT id, 1, 'PUBLISHED' FROM forms;

/* ===== Samsung 전용 Sections 삽입 ===== */
INSERT INTO form_sections (form_version_id, title, position)
SELECT fv.id, s.title, s.position
FROM form_versions fv
JOIN forms f       ON fv.form_id = f.id
JOIN companies c   ON f.company_id = c.id
JOIN (
    SELECT '이력서 제목' AS title, 1 AS position
    UNION ALL SELECT '직무 관련 정보', 2
    UNION ALL SELECT '자기소개서', 3
) AS s
WHERE c.key_slug = 'samsung';

/* 삼성 - '이력서 제목'(position 1) 섹션 문항 */
INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'form_title', '이력서 제목', 'SHORT_TEXT', 1, 100, 1, '등록된 이력서 목록에 표기될 제목을 작성해주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '이력서 제목'
WHERE c.key_slug = 'samsung';

/* 삼성 - '직무 관련 정보'(position 2)섹션 문항 */
INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'activities', '대내외 활동 / 공모전', 'LONG_TEXT', 1, 500, 1, '대내외 활동 또는 공모전 수상경력을 자유롭게 작성해 주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '직무 관련 정보'
WHERE c.key_slug = 'samsung';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'qualifications', '자격증', 'SHORT_TEXT', 1, 150, 2, '지원 직무 관련 자격증이 있다면 작성해주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '직무 관련 정보'
WHERE c.key_slug = 'samsung';


/* 삼성 - '자기소개서'(position 3) 섹션 문항 */
INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position)
SELECT fv.id, fs.id, 'hobby', '취미', 'SHORT_TEXT', 1, 100, 1
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsung';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position)
SELECT fv.id, fs.id, 'specialty', '특기', 'SHORT_TEXT', 1, 100, 2
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsung';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position)
SELECT fv.id, fs.id, 'respect', '존경하는 인물', 'SHORT_TEXT', 1, 100, 3
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsung';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'motivation', '삼성전자를 지원한 이유와 입사 후 회사에서 이루고 싶은 꿈을 기술하십시오', 'LONG_TEXT', 1, 700, 4, '삼성전자를 지원하게 된 계기와 입사 후 포부에 대해 구체적으로 작성해주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsung';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'growth', '본인의 성장과정을 간략히 기술하되 현재의 자신에게 가장 큰 영향을 끼친 사건, 인물 등을 포함하여 기술하시기 바랍니다.(작품 속 가상인물도 가능)', 'LONG_TEXT', 1, 1500, 5, '성장과정에서 자신에게 큰 영향을 준 경험이나 인물에 대해 구체적으로 작성해주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsung';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'issue', '최근 사회이슈 중 중요하다고 생각되는 한가지를 선택하고 이에 관한 자신의 견해를 기술해주세요.', 'LONG_TEXT', 1, 1000, 6, '관심 있는 사회 이슈를 선택하고 자신만의 관점과 해결방안을 제시해주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsung';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'skill', '지원 직무 관련 본인의 전문지식과 경험을 작성하고, 본인이 지원 직무에 적합한 사유를 삼성전자 제품과 서비스 사용 경험을 기반으로 기술하시기 바랍니다.', 'LONG_TEXT', 1, 1000, 7, '삼성전자 제품과 서비스 사용 경험을 바탕으로 전문성과 경험, 자신의 직무 적합 사유를 구체적으로 작성해주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsung';



/* ===== LG CNS 전용 Sections 삽입 ===== */
--INSERT INTO form_sections (form_version_id, title, position)
--SELECT fv.id, s.title, s.position
--FROM form_versions fv
--JOIN forms f       ON fv.form_id = f.id
--JOIN companies c   ON f.company_id = c.id
--JOIN (
--    SELECT '이력서 제목' AS title, 1 AS position
--    UNION ALL SELECT '직무 관련 정보', 2
--    UNION ALL SELECT '전공 수업 프로젝트', 3
--    UNION ALL SELECT '자기소개서', 4
--) AS s
--WHERE c.key_slug = 'lg-cns';

