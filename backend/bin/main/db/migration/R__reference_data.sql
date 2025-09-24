/* ===================== 초기 데이터 시드 ===================== */
-- companies
INSERT INTO companies (key_slug, name, company_values, description)
VALUES
  ('samsungdx', '삼성전자', '열정, 창의혁신, 도덕성', '삼성전자 DX부문은 인재와 기술을 바탕으로 최고의 제품·서비스로 인류 사회에 공헌하며 글로벌 No.1 IT기업을 지향합니다. 주요 사업은 ▲영상 디스플레이 솔루션 ▲AI·SmartThings 기반 디지털 가전 ▲글로벌 선도 모바일 경험 ▲AI·가상화 네트워크 솔루션 ▲의료기기 진단 신뢰성 향상입니다. 인재상은 열정·창의혁신·도덕성을 갖춘 인재입니다.'),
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
WHERE c.key_slug = 'samsungdx';

/* 삼성 - '이력서 제목'(position 1) 섹션 문항 */
INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'form_title', '이력서 제목', 'SHORT_TEXT', 1, 100, 1, '등록된 이력서 목록에 표기될 제목을 작성해주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '이력서 제목'
WHERE c.key_slug = 'samsungdx';

/* 삼성 - '직무 관련 정보'(position 2)섹션 문항 */
INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'activities', '대내외 활동 / 공모전', 'LONG_TEXT', 1, 500, 1, '대내외 활동 또는 공모전 수상경력을 자유롭게 작성해 주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '직무 관련 정보'
WHERE c.key_slug = 'samsungdx';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'qualifications', '자격증', 'SHORT_TEXT', 1, 150, 2, '지원 직무 관련 자격증이 있다면 작성해주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '직무 관련 정보'
WHERE c.key_slug = 'samsungdx';


/* 삼성 - '자기소개서'(position 3) 섹션 문항 */
INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position)
SELECT fv.id, fs.id, 'hobby', '취미', 'SHORT_TEXT', 1, 100, 1
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsungdx';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position)
SELECT fv.id, fs.id, 'specialty', '특기', 'SHORT_TEXT', 1, 100, 2
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsungdx';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position)
SELECT fv.id, fs.id, 'respect', '존경하는 인물', 'SHORT_TEXT', 1, 100, 3
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsungdx';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'motivation', '삼성전자를 지원한 이유와 입사 후 회사에서 이루고 싶은 꿈을 기술하십시오', 'LONG_TEXT', 1, 700, 4, '삼성전자를 지원하게 된 계기와 입사 후 포부에 대해 구체적으로 작성해주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsungdx';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'growth', '본인의 성장과정을 간략히 기술하되 현재의 자신에게 가장 큰 영향을 끼친 사건, 인물 등을 포함하여 기술하시기 바랍니다.(작품 속 가상인물도 가능)', 'LONG_TEXT', 1, 1500, 5, '성장과정에서 자신에게 큰 영향을 준 경험이나 인물에 대해 구체적으로 작성해주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsungdx';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'issue', '최근 사회이슈 중 중요하다고 생각되는 한가지를 선택하고 이에 관한 자신의 견해를 기술해주세요.', 'LONG_TEXT', 1, 1000, 6, '관심 있는 사회 이슈를 선택하고 자신만의 관점과 해결방안을 제시해주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsungdx';

INSERT INTO form_questions
(form_version_id, section_id, key_slug, label, input_type, required, max_length, position, placeholder)
SELECT fv.id, fs.id, 'skill', '지원 직무 관련 본인의 전문지식과 경험을 작성하고, 본인이 지원 직무에 적합한 사유를 삼성전자 제품과 서비스 사용 경험을 기반으로 기술하시기 바랍니다.', 'LONG_TEXT', 1, 1000, 7, '삼성전자 제품과 서비스 사용 경험을 바탕으로 전문성과 경험, 자신의 직무 적합 사유를 구체적으로 작성해주세요.'
FROM companies c
JOIN forms f            ON f.company_id = c.id
JOIN form_versions fv   ON fv.form_id = f.id
JOIN form_sections fs   ON fs.form_version_id = fv.id AND fs.title = '자기소개서'
WHERE c.key_slug = 'samsungdx';



/* ===== LG CNS 전용 Sections 삽입 ===== */
-- INSERT INTO form_sections (form_version_id, title, position)
-- SELECT fv.id, s.title, s.position
-- FROM form_versions fv
-- JOIN forms f       ON fv.form_id = f.id
-- JOIN companies c   ON f.company_id = c.id
-- JOIN (
--     SELECT '이력서 제목' AS title, 1 AS position
--     UNION ALL SELECT '직무 관련 정보', 2
--     UNION ALL SELECT '전공 수업 프로젝트', 3
--     UNION ALL SELECT '자기소개서', 4
-- ) AS s
-- WHERE c.key_slug = 'lg-cns';

/* ===================== Jobs 초기 데이터 ===================== */
INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, '영상디스플레이사업부 - 애플리케이션 개발', '전 제품군 공통 애플리케이션(Home UI, OOBE, 접근성 등)을 개발·차별화하여 UX와 제품 경쟁력을 강화하고 AI 기반 스마트 사용자 환경을 설계한다. 핵심업무는 코어·차별화 앱 개발, UX 개선, 프로젝트 관리·리스크 선제 대응. 요구역량은 SW 전공/경력, 다양한 언어 기반 프로그래밍, 글로벌 협업을 위한 영어 커뮤니케이션과 팀워크. 우대는 C++/C#/Java/WPF, UX 가이드 문서, Front-end·임베디드 SW 경험. 커리어 비전은 TV/디스플레이 앱·UX/AI 전문성 고도화로 글로벌 경쟁력 확보. 인재상은 변화·혁신에 주도적이고 문제 해결에 독창적 접근을 하는 창의적 도전자.\n\n[보유역량/스킬] C++, C#, Java, WPF, Front-end, 임베디드 소프트웨어, UX, 영어 회화'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = '영상디스플레이사업부 - 애플리케이션 개발'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, 'DA사업부 - 애플리케이션 개발', '가전제품(냉장고/세탁기/에어컨/로봇청소기 등)과 연계되는 핵심/모바일 애플리케이션을 Android/iOS/Tizen 등 다양한 OS·디바이스로 개발한다. 스마트홈·SmartThings 연계, Native·Web·AI 기반 기능 구현, 기기 제어·상태 모니터링 UX 설계가 주요 과제. 요구역량은 모바일/클라우드 연동 경험, 제품·서비스 기획과 협업 능력, 영어 커뮤니케이션. 우대는 대규모 앱 운영, IoT 디바이스 연동, 음성/카메라/센서 활용, 스토어 배포·지표 운영 경험. 커리어 비전은 글로벌 스마트홈 플랫폼을 선도하는 앱·서비스 전문성 확보. 인재상은 고객가치 중심, 데이터 기반 개선, 빠른 실험·학습에 강한 개발자.\n\n[보유역량/스킬] Android, iOS, Tizen, Java, Kotlin, Swift, TypeScript, React, Angular, C/C++, C#, Spring, REST API, IoT, SmartThings'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = 'DA사업부 - 애플리케이션 개발'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, '네트워크사업부 - 애플리케이션 개발', '네트워크 장비/서비스의 통신 레이어 기능과 운영도구를 소프트웨어 애플리케이션으로 구현하여 차세대 통신 경험을 만든다. 통신 표준·프로토콜을 반영한 기능 개발, 성능/안정성 튜닝, 글로벌 현장 요구 반영, Cloud Native 기반 도구·포털 개발을 수행. 요구역량은 통신/네트워크 기본, 자료구조·알고리즘, C/C++·Python 등 시스템 프로그래밍. 우대는 3GPP/CTS/프로토콜 이해, Kubernetes·Docker·Cloud, 오픈소스 활용·기여 경험. 커리어 비전은 글로벌 통신 SW에서 풀스택 역량 확장과 서비스 운영 자동화 전문성 확보. 인재상은 표준을 빠르게 흡수해 실용 솔루션으로 전환하는 엔지니어.\n\n[보유역량/스킬] C, C++, Python, Kubernetes, Docker, Cloud, Linux, 3GPP, 프로토콜, Cloud Native, Open Source'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = '네트워크사업부 - 애플리케이션 개발'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, '네트워크사업부 - 서버 소프트웨어', 'AI 기반 네트워크 운영·관리를 자동화하는 서버/플랫폼을 설계·개발한다. 장비·서비스 상태 수집과 분석 파이프라인, 제어용 API/서비스, 대규모 분산 처리, Cloud Native 기반 마이크로서비스/데브옵스가 주요 과제. 요구역량은 분산시스템·데이터엔지니어링 이해, Python/Java, 컨테이너·클라우드 활용. 우대는 3GPP·프로토콜, Kubernetes/Cloud/Docker, ML 라이브러리(TensorFlow/Scikit-learn)와 모델 서빙, MLOps. 커리어 비전은 5G/6G 네트워크 지능형 자동화와 서비스 운영 SW 전문가로 성장. 인재상은 대규모 트래픽/신뢰성 조건에서 아키텍처를 정교화하는 실전형 개발자.\n\n[보유역량/스킬] Python, Java, Kubernetes, Docker, Cloud, TensorFlow, Scikit-learn, MLOps, Microservices, API, 분산시스템'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = '네트워크사업부 - 서버 소프트웨어'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, '영상디스플레이사업부 - 시스템 소프트웨어', '디스플레이·디바이스의 시스템 소프트웨어를 설계하여 제품 안정성·성능을 최적화한다. 최신 디스플레이 연구를 반영한 기능/드라이버 개발, 성능 튜닝·메모리/전력 최적화, 품질 이슈 진단·해결, 생산·서비스 협업이 핵심. 요구역량은 임베디드·OS·Linux 시스템 프로그래밍, C/C++, 하드웨어·펌웨어와의 연동 이해, 팀 협업. 우대는 Linux System/Driver, 멀티미디어/코덱, 모바일/Full Stack 경험. 커리어 비전은 차세대 디스플레이 플랫폼 SW 전문성 확보와 글로벌 제품 경험. 인재상은 문제를 구조화해 저비용·고효율로 해결하는 엔지니어.\n\n[보유역량/스킬] C, C++, Linux, Embedded, Device Driver, 멀티미디어, 코덱, Performance Tuning, Full Stack'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = '영상디스플레이사업부 - 시스템 소프트웨어'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, 'DAA사업부 - 시스템 소프트웨어', '가전 Core Framework·플랫폼과 드라이버/펌웨어/통신 스택 등 시스템 소프트웨어를 개발한다. 하드웨어 기능을 효율적으로 노출하는 API·서비스, Tizen·RTOS·무선 디바이스 드라이버, 보안·OTA·품질 자동화를 수행. 요구역량은 임베디드/OS/네트워크, C/C++·Java·Linux·디바이스 드라이버, 시스템 아키텍처. 우대는 Linux 기반 임베디드 시스템, BSP·Kernel Driver·보드 포팅, 네트워크 스택, MCU·센서·전원 관리. 커리어 비전은 글로벌 가전 플랫폼의 안정성과 확장성을 주도하는 시스템 SW 전문가. 인재상은 하드웨어·소프트웨어 경계에서 문제를 끝까지 파고드는 개발자.\n\n[보유역량/스킬] C, C++, Java, Linux, Embedded, Device Driver, BSP, Kernel, Tizen, RTOS, Network Stack, MCU'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = 'DAA사업부 - 시스템 소프트웨어'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, 'MX사업부 - 시스템 소프트웨어', '스마트폰/워치/버즈/태블릿 등 디바이스의 OS·시스템 SW를 설계·개발한다. Device Driver·Kernel·Firmware 개발, 성능/안정성·전력 최적화, On-Device AI 환경과의 연동, 다양한 하드웨어 지원과 신규 기능 통합이 주요 업무. 요구역량은 임베디드·OS·Android/Linux, C/C++·Java/Kotlin, 성능·메모리·동시성 제어. 우대는 Android OS 내부, 드라이버/커널, 보안·부팅·전원, 대규모 단말 출시/운영 경험. 커리어 비전은 Galaxy 디바이스 시스템 소프트웨어 전문가로 성장하여 글로벌 사용자 경험 혁신 기여. 인재상은 제품 완성도와 사용성을 데이터로 증명하는 엔지니어.\n\n[보유역량/스킬] C, C++, Java, Kotlin, Android, Linux, Device Driver, Kernel, Firmware, Performance'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = 'MX사업부 - 시스템 소프트웨어'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, '생산기술연구소 - 제조 소프트웨어', 'DX 제조시설의 설비 제어 SW, 스마트팩토리·스마트제조 구축, 공정 Digital Twin을 연구·개발한다. 비전/로봇/설비 연동 제어, 공정 자동화 알고리즘·데이터 분석, 장비 상태 감시·예지보전, 2D/3D 비전·정밀 계측·검사 소프트웨어 개발이 핵심. 요구역량은 C/C++·Python, OS·임베디드·실시간 제어, 공정·설비 이해와 협업. 우대는 로봇/PLC/필드버스/산업용 네트워크, OpenCV·딥러닝 비전, 시뮬레이션·모델링, 산업 데이터 수집·분석. 커리어 비전은 제조 자동화·디지털 트윈 전문성으로 고품질/고효율 생산 실현. 인재상은 현장 문제를 데이터와 제어기술로 빠르게 해결하는 실무형 개발자.\n\n[보유역량/스킬] C, C++, Python, Vision, OpenCV, Robot, PLC, Fieldbus, Digital Twin, Industrial Data, Embedded, Real-time Control'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = '생산기술연구소 - 제조 소프트웨어'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, 'MX사업부 - 인공지능(수원)', '디바이스 상에서 동작하는 On-Device AI Agent와 AI 기능을 설계·개발하여 새로운 사용자 경험을 제공한다. 모델 설계·경량화·추론 최적화, 데이터 파이프라인·평가·서비스 연동, 프론트/백엔드·디바이스 간 연계 UX 구현을 수행. 요구역량은 생성형 AI/멀티모달·LLM·DL 기본기, Python·PyTorch/TensorFlow, 제품화·협업 역량. 우대는 RAG/멀티에이전트/경량화·온디바이스 추론, 프롬프트·후처리, 모바일/PC·클라우드 연동. 커리어 비전은 Galaxy AI 경험을 확장하는 핵심 AI 플랫폼·에이전트 전문가. 인재상은 실험·학습 속도가 빠르고 사용자 가치 중심으로 결과를 만들어내는 개발자.\n\n[보유역량/스킬] Python, PyTorch, TensorFlow, LLM, RAG, On-Device AI, Model Compression, Prompt Engineering, MLOps, Backend, Frontend'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = 'MX사업부 - 인공지능(수원)'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, 'MX사업부(구미) - 인공지능', '제조·품질 환경을 위한 Hub형 AI 솔루션을 개발하여 생산 효율·품질을 고도화한다. 컴퓨터비전·시계열·이상탐지 기반 공정 분석, 최신 모델·트렌드 적용, Big Data 파이프라인 구축 및 OT/IT 통합 솔루션 구현이 핵심. 요구역량은 AI/소프트웨어 전반, 데이터 수집·전처리·모델링·배포, 현장 협업 역량. 우대는 Vision·시뮬/튜닝·LLM·Agentic AI, Java/JS/HTML/Python/C/C++, 클라우드·데이터 엔지니어링, 제조 데이터·도메인 경험. 커리어 비전은 스마트팩토리 AI 솔루션 전문가로 생산성 혁신 주도. 인재상은 현장 문제를 데이터와 AI로 빠르게 검증·적용하는 실전형 엔지니어.\n\n[보유역량/스킬] Python, OpenCV, Vision, Time-series, Anomaly Detection, LLM, Agentic AI, Java, JavaScript, HTML, C/C++, Cloud, Big Data, MLOps'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = 'MX사업부(구미) - 인공지능'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, 'Samsung Research(서울) - 인공지능', 'DX 제품의 사용자 경험/생산성 향상을 위한 생성형 AI 모델 연구개발을 수행한다. 텍스트/음성/영상 등 멀티모달 데이터 분석·모델링, AI Agent 설계·최적화, 대규모 모델 경량화·온디바이스 적용, 글로벌 협업을 통한 AI 플랫폼 고도화가 주요 업무. 요구역량은 AI/ML/딥러닝 기본, 데이터 전처리·학습·분석, Python/PyTorch/TensorFlow 등. 우대는 최신 AI 모델 개발·논문 구현 경험, 대규모 모델 학습·최적화, 클라우드·MLOps. 커리어 비전은 차세대 온디바이스 AI 전문성으로 글로벌 AI 서비스 혁신 기여. 인재상은 AI 성능과 실용성을 동시에 끌어올릴 실험적·도전적 개발자.\n\n[보유역량/스킬] Python, PyTorch, TensorFlow, AI, ML, Deep Learning, On-Device AI, MLOps'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = 'Samsung Research(서울) - 인공지능'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, '생산기술연구소(수원) - 인공지능', '스마트팩토리 구축을 위한 비전·AI 기반 검사·제어 소프트웨어 개발을 수행한다. 영상 데이터 실시간 분석·모델 학습·이상 탐지, Vision 기반 검사 자동화, UI/UX 연계, Edge AI·로봇·설비와 연동한 AI 시스템 구현이 핵심. 요구역량은 C/C++·Python, OS·임베디드, SW 프로그래밍 및 공정/설비 이해. 우대는 비전·로봇·Edge AI·산업용 네트워크, 딥러닝 기반 영상 처리 경험. 커리어 비전은 제조·로봇 소프트웨어와 Vision AI 전문가로 성장. 인재상은 제조 현장 문제를 데이터 기반 AI로 빠르게 해결하는 실전형 엔지니어.\n\n[보유역량/스킬] C, C++, Python, Vision, OpenCV, Edge AI, Embedded, Robotics, Deep Learning'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = '생산기술연구소(수원) - 인공지능'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, 'Global CS센터(수원) - 품질', 'DX 가전/TV/모바일 제품의 품질을 분석·개선하고 사전/사후 검증 체계를 구축한다. 신제품 품질 평가, 시험/검증 프로세스 운영, AI/빅데이터 기반 품질 분석, 글로벌 고객 클레임 분석·대응이 핵심. 요구역량은 품질/전자/소프트웨어 전공, 시험·인증 경험, 데이터 분석/통계, Python/R 등. 우대는 가전/모바일 품질 경험, SW·HW 통합 검증, 글로벌 협업 경험. 커리어 비전은 글로벌 품질 전문성과 제품 신뢰성 확보. 인재상은 고객 목소리를 데이터로 읽고 품질 향상으로 이어가는 분석적 개발자.\n\n[보유역량/스킬] Python, R, AI, Big Data, 품질검증, 데이터 분석, 통계, HW/SW 통합검증'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = 'Global CS센터(수원) - 품질'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, 'Global CS센터(수원) - 서비스', 'DX 제품의 국내외 서비스 정책과 운영을 총괄하며 고객 만족도 향상을 지원한다. 해외 법인·파트너 협업, 서비스 데이터 분석·예측, AI/챗봇 기반 서비스 자동화, SCM·부품 관리 프로세스 구축이 주요 업무. 요구역량은 서비스/전기전자 전공, 경영/품질/데이터 분석 이해, Python/SQL. 우대는 글로벌 서비스 기획·운영 경험, 데이터 분석·예측 모델링, 고객 경험 기반 서비스 기획. 커리어 비전은 글로벌 서비스 주체자로 성장하며 고객 신뢰와 효율적 서비스 혁신을 주도. 인재상은 고객 관점에서 문제를 발견하고 개선안을 데이터로 제시하는 서비스 전문가.\n\n[보유역량/스킬] Python, SQL, 데이터 분석, 서비스 기획, SCM, AI 챗봇, 운영관리'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = 'Global CS센터(수원) - 서비스'
  );

INSERT INTO jobs (company_id, name, job_description)
SELECT c.id, 'DAA사업부(광주) - 생산기술', '가전제품 생산성을 높이기 위한 설비 제어·자동화·검사/검증 소프트웨어를 개발한다. 공정 최적화, 생산 품질 향상, 설비 진단/예지보전, 3D CAD·시뮬레이션 기반 공정 설계, 로봇/AI 적용 자동화 라인 구축이 핵심. 요구역량은 기계/전기/전자/제어 전공, 설계·시뮬레이션·프로그램 구현 경험, C/C++·Python. 우대는 CATIA/SolidWorks 등 CAD, 로봇/PLC, 공정 자동화·스마트팩토리 경험. 커리어 비전은 글로벌 생산기술 전문가로 성장하여 고품질/고효율 제조 혁신 기여. 인재상은 생산 현장에서 설비와 데이터를 함께 이해하고 개선하는 엔지니어.\n\n[보유역량/스킬] C, C++, Python, CATIA, SolidWorks, Robot, PLC, 스마트팩토리, 3D CAD, Simulation'
FROM companies c
WHERE c.key_slug = 'samsungdx'
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.company_id = c.id AND j.name = 'DAA사업부(광주) - 생산기술'
  );