import os
import time
import json

from dotenv import load_dotenv
import google.generativeai as genai
from typing import Dict, Any
from pydantic import ValidationError

from app.schemas.analysis_result_schema import AnalysisResult
from app.config.logger_config import logger # Import logger

load_dotenv()

def upload_video_to_gemini(video_path: str):
    """로컬 비디오 파일을 Gemini에 업로드합니다."""
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        logger.critical("오류: GOOGLE_API_KEY 환경 변수를 설정해주세요. (reason: API key missing)")
        return None
    genai.configure(api_key=api_key)

    try:
        logger.debug(f"Gemini에 파일 업로드 시작: video_path={video_path}")
        video_file = genai.upload_file(path=video_path)
        while video_file.state.name == "PROCESSING":
            logger.debug(f"Gemini 파일 처리 중: file_name={video_file.name}")
            time.sleep(5)
            video_file = genai.get_file(video_file.name)
        if video_file.state.name == "FAILED":
            raise ValueError(f"{video_file.name} 파일 처리 실패.")
        logger.debug(f"Gemini 파일 업로드 완료: file_name={video_file.name}")
        return video_file
    except Exception as e:
        logger.error(f"파일 업로드 중 오류 발생: error={str(e)}", exc_info=True)
        return None


# --- [수정된 부분 1] ---
# PROMPT에서 질문 리스트({questions_list_for_prompt}) 부분을 제거했습니다.
# 질문은 아래 run_analysis 함수에서 동적으로 전달됩니다.
PROMPT = """
[1. 분석 기본 정보]
당신이 분석해야 할 면접의 기본 정보는 다음과 같습니다. 이 컨텍스트를 완벽하게 숙지하고 모든 분석에 반영해 주세요.

1.1. 지원 회사 정보:
- 회사명: {companyName}
- 회사의 인재상: {companyValues}

1.2. 지원 직무 정보:
- 직무명: {jobTitle}
- 핵심 요구 역량: {requiredSkills}
- 상세 직무 기술서:
'''
{jobDescription}
'''

1.3. 지원자 정보:
- 자기소개서:
'''
{coverLetter}
'''

[2. 분석 대상]
이제부터 각 질문과 그에 해당하는 답변 영상이 순서대로 제공됩니다. 각 질문에 대한 답변 영상을 개별적으로 그리고 종합적으로 분석해야 합니다.

[3. 핵심 과제 및 단계별 지침]
당신은 다음 4단계의 사고 과정을 거쳐 최종 결과물을 만들어야 합니다.

- 1단계: 개별 영상 심층 분석
각 질문과 답변 영상을 하나씩 분석합니다. 답변 내용의 논리성, 표현력, 목소리, 시선, 자세, 어휘 등 모든 관찰 가능한 요소를 세밀하게 평가합니다.

- 2단계: 교차 검증 및 신뢰도 평가
면접 답변 내용을 지원자가 제출한 자기소개서, 그리고 회사가 요구하는 직무 역량 및 인재상과 비교 분석합니다. 경험의 일관성, 역량의 일치도, 가치관의 부합도를 평가하여 응답의 전체적인 신뢰도를 판단합니다.

- 3단계: 종합 분석 및 역량 도출
개별 분석 결과를 종합하여 지원자의 핵심 역량(직무 전문성, 논리적 사고력, 커뮤니케이션 역량 등)을 평가합니다. 면접 전반에서 드러나는 강점과 약점을 명확하게 식별하고, 성장 잠재력을 예측합니다.

- 4단계: 최종 리포트 생성
위 모든 분석 내용을 바탕으로, 아래 **[4. 출력 형식]**에 명시된 JSON 스키마를 완벽하게 준수하여 최종 분석 리포트를 작성합니다.

[4. 출력 형식]
분석 결과는 아래 명시된 JSON 스키마를 반드시, 그리고 완벽하게 준수하여 단 하나의 JSON 객체만을 출력해야 합니다.
어떠한 추가 설명이나 ```json, ``` 와 같은 마크다운 문법도 절대 포함해서는 안 됩니다.
오직 순수한 JSON 객체만 응답으로 생성해야 합니다. 모든 키와 값이 포함되어야 하며, 모든 텍스트는 한국어로 작성되어야 합니다.
매우 중요: 당신의 응답은 반드시 중괄호로 시작하고 중괄호로 끝나야 합니다.

--- START OF JSON SCHEMA ---
{output_schema_json}
--- END OF JSON SCHEMA ---

위 스키마 구조를 완벽히 따르는 JSON을 생성해주세요.
"""


def run_analysis(interview_data: Dict[str, Any]):
    """면접 데이터 전체를 받아 종합 분석을 실행하며, 실패 시 재시도 로직을 포함합니다."""
    local_video_paths = []
    gemini_video_files = []
    analysis_result = None
    
    try:
        # 1. 모든 비디오 로컬 경로에서 가져오기
        for question in interview_data.get("questions", []):
            local_path = question["videoUrl"]
            logger.debug(f"비디오 경로 확인 중: {local_path}")
            if not os.path.exists(local_path):
                logger.error(f"파일이 존재하지 않습니다: {local_path}")
                raise Exception(f"{local_path} 경로에서 파일을 찾을 수 없습니다.")
            logger.debug(f"파일 존재 확인: {local_path}")
            local_video_paths.append(local_path)
        
        # 2. 모든 비디오 Gemini에 업로드
        for path in local_video_paths:
            logger.debug(f"Gemini 업로드 시도 중: {path}")
            gemini_file = upload_video_to_gemini(path)
            if not gemini_file:
                logger.error(f"Gemini 업로드 실패: {path}")
                raise Exception(f"{path} Gemini 업로드 실패")
            logger.debug(f"Gemini 업로드 성공: {path}, file_name={gemini_file.name}")
            gemini_video_files.append(gemini_file)

        # --- [수정된 부분 2] ---
        # 프롬프트와 비디오를 순차적으로 짝지어 전달하는 방식으로 변경
        job_info = interview_data.get("jobInfo", {})
        company_info = interview_data.get("companyInfo", {})
        output_schema_json = json.dumps(AnalysisResult.model_json_schema(), indent=2, ensure_ascii=False)

        # 3.1. 질문 목록이 없는 기본 프롬프트 생성
        base_prompt_text = PROMPT.format(
            companyName=company_info.get("companyName", "N/A"),
            companyValues=", ".join(company_info.get("companyValues", [])),
            jobTitle=job_info.get("jobTitle", "N/A"),
            requiredSkills=", ".join(job_info.get("requiredSkills", [])),
            jobDescription=company_info.get("jobDescription", "N/A"),
            coverLetter=interview_data.get("coverLetter", "N/A"),
            output_schema_json=output_schema_json
        )

        # 3.2. 최종 콘텐츠 리스트 구성: 기본 프롬프트로 시작
        final_contents = [base_prompt_text]
        
        questions = interview_data.get("questions", [])
        # zip을 사용하여 질문과 업로드된 파일을 짝지음
        for question, gemini_file in zip(questions, gemini_video_files):
            # 각 질문 텍스트와 비디오 파일을 순서대로 리스트에 추가
            question_text = f"\n--- 다음 질문과 영상을 분석하세요 ---\n질문: {question['questionText']}"
            final_contents.append(question_text)
            final_contents.append(gemini_file)

        # 3.3. 모든 질문-영상 쌍을 전달한 후, 최종 JSON 생성을 요청하는 마무리 텍스트 추가
        final_contents.append("\n--- 모든 분석 완료 ---\n지금까지 제공된 모든 질문과 영상 분석 내용을 종합하여, [4. 출력 형식]에 명시된 JSON 스키마에 맞춰 최종 리포트를 생성해 주세요.")

        # 4. Gemini API 호출 (재시도 로직 포함)
        max_retries = 3
        last_exception = None

        for attempt in range(max_retries):
            try:
                logger.info(f"Gemini API 호출 시도: attempt={attempt + 1}, max_retries={max_retries}")
                model = genai.GenerativeModel(os.getenv("ANALYZE_GEMINI_MODEL"))
                response = model.generate_content(final_contents, request_options={"timeout": 1800})
                logger.debug(f"Gemini API 호출 성공: attempt={attempt + 1}")

                cleaned_response_text = response.text.strip().replace("```json", "").replace("```", "")
                
                raw_result = json.loads(cleaned_response_text)

                # 5. Pydantic 모델로 결과 검증
                validated_result = AnalysisResult.model_validate(raw_result)
                analysis_result = validated_result.model_dump()

                last_exception = None
                break  # 성공 시 루프 탈출

            except (ValidationError, json.JSONDecodeError) as e:
                last_exception = e
                logger.warning(f"유효성 검사 또는 JSON 파싱 오류 발생: attempt={attempt + 1}, error={str(e)}")
                
                if attempt < max_retries - 1:
                    # 재시도를 위한 오류 수정 프롬프트 추가
                    retry_prompt = (
                        "\n\n[오류 수정 요청]\n\n"
                        "이전 생성 시도에서 다음과 같은 유효성 검사 오류가 발생했습니다.\n\n"
                        f"{e}\n\n"
                        "이 오류를 반드시 수정하여, 제공된 JSON 스키마를 완벽하게 준수하는 결과물을 다시 생성해 주세요."
                    )
                    # 오류 수정 요청을 final_contents의 마지막에 추가
                    final_contents.append(retry_prompt)
                else:
                    logger.error(f"최대 재시도 횟수에 도달했습니다. 분석을 최종 실패 처리합니다: max_retries={max_retries}")

        if last_exception:
            raise last_exception

    except Exception as e:
        logger.critical(f"종합 분석 프로세스 중 심각한 오류 발생: error={str(e)}", exc_info=True)
        analysis_result = None
        
    return analysis_result