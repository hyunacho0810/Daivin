# 표준 라이브러리
import os
import time
import json
from typing import Dict, Any

# 서드파티 라이브러리
import google.generativeai as genai
from dotenv import load_dotenv
from pydantic import ValidationError

# 내부 애플리케이션 임포트
from app.schemas.analysis_result_schema import AnalysisResult
from app.config.logger_config import logger

# .env 파일에서 환경 변수 로드
load_dotenv()


def upload_video_to_gemini(video_path: str):
    """로컬 비디오 파일을 Gemini API에 업로드하고 처리 상태를 확인합니다."""
    # API 키 확인
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        logger.critical("GOOGLE_API_KEY 환경 변수가 설정되지 않았습니다.")
        return None
    genai.configure(api_key=api_key)

    try:
        # 파일 업로드 시작
        logger.debug(f"Gemini에 파일 업로드 시작: {video_path}")
        video_file = genai.upload_file(path=video_path)
        
        # 파일 처리 상태 확인 (폴링 방식)
        while video_file.state.name == "PROCESSING":
            logger.debug(f"Gemini 파일 처리 중: {video_file.name}")
            time.sleep(5) # 5초 대기 후 다시 확인
            video_file = genai.get_file(video_file.name)
            
        # 처리 실패 시 예외 발생
        if video_file.state.name == "FAILED":
            raise ValueError(f"{video_file.name} 파일 처리 실패.")
            
        logger.debug(f"Gemini 파일 업로드 및 처리 완료: {video_file.name}")
        return video_file
        
    except Exception as e:
        logger.error(f"파일 업로드 중 오류 발생: {str(e)}", exc_info=True)
        return None


# Gemini API에 전달할 프롬프트 템플릿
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
- 분석 결과는 아래 명시된 JSON 스키마를 반드시, 그리고 완벽하게 준수하여 단 하나의 JSON 객체만을 출력해야 합니다.
- 어떠한 추가 설명이나 ```json, ``` 와 같은 마크다운 문법도 절대 포함해서는 안 됩니다.
- 오직 순수한 JSON 객체만 응답으로 생성해야 합니다. 모든 키와 값이 포함되어야 하며, - 모든 텍스트는 한국어로 작성되어야 합니다.
- 매우 중요: 당신의 응답은 반드시 중괄호로 시작하고 중괄호로 끝나야 합니다.
- 모든 score는 100점 만점 기준으로 평가합니다.
- score는 보통 정도로 잘한 경우 50점을 기준으로 합니다.
- 모든 scale은 1~5 까지로 평가하되, 각각 매우 나쁨, 나쁨, 보통, 좋음, 매우 좋음 순으로 평가합니다.
- timeline의 timestamp는 첫 영상부터 시간을 누적하여 출력합니다. 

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
        # 1. 로컬 비디오 경로 확인
        for question in interview_data.get("questions", []):
            local_path = question["videoUrl"]
            logger.debug(f"비디오 경로 확인 중: {local_path}")
            if not os.path.exists(local_path):
                logger.error(f"파일이 존재하지 않습니다: {local_path}")
                raise FileNotFoundError(f"{local_path} 경로에서 파일을 찾을 수 없습니다.")
            logger.debug(f"파일 존재 확인: {local_path}")
            local_video_paths.append(local_path)
        
        # 2. 모든 비디오를 Gemini에 업로드
        for path in local_video_paths:
            logger.debug(f"Gemini 업로드 시도 중: {path}")
            gemini_file = upload_video_to_gemini(path)
            if not gemini_file:
                raise Exception(f"{path} Gemini 업로드 실패")
            logger.debug(f"Gemini 업로드 성공: {path}, file_name={gemini_file.name}")
            gemini_video_files.append(gemini_file)

        # 3. Gemini API에 전달할 콘텐츠 구성
        job_info = interview_data.get("jobInfo", {})
        company_info = interview_data.get("companyInfo", {})
        output_schema_json = json.dumps(AnalysisResult.model_json_schema(), indent=2, ensure_ascii=False)

        # 3.1. 기본 프롬프트 생성
        base_prompt_text = PROMPT.format(
            companyName=company_info.get("companyName", "N/A"),
            companyValues=", ".join(company_info.get("companyValues", [])),
            jobTitle=job_info.get("jobTitle", "N/A"),
            requiredSkills=", ".join(job_info.get("requiredSkills", [])),
            jobDescription=company_info.get("jobDescription", "N/A"),
            coverLetter=interview_data.get("coverLetter", "N/A"),
            output_schema_json=output_schema_json
        )

        # 3.2. 최종 콘텐츠 리스트 구성 (프롬프트 + 질문/영상 쌍)
        final_contents = [base_prompt_text]
        questions = interview_data.get("questions", [])
        for question, gemini_file in zip(questions, gemini_video_files):
            question_text = f"\n--- 다음 질문과 영상을 분석하세요 ---\n질문: {question['questionText']}"
            final_contents.append(question_text)
            final_contents.append(gemini_file)

        # 3.3. 최종 리포트 생성 요청 문구 추가
        final_contents.append("\n--- 모든 분석 완료 ---\n지금까지 제공된 모든 질문과 영상 분석 내용을 종합하여, [4. 출력 형식]에 명시된 JSON 스키마에 맞춰 최종 리포트를 생성해 주세요.")

        # 4. Gemini API 호출 (재시도 로직 포함)
        max_retries = 3
        last_exception = None

        for attempt in range(max_retries):
            try:
                logger.info(f"Gemini API 호출 시도 ({attempt + 1}/{max_retries})")
                model = genai.GenerativeModel(os.getenv("ANALYZE_GEMINI_MODEL"))
                response = model.generate_content(final_contents, request_options={"timeout": 1800})
                logger.debug(f"Gemini API 호출 성공 ({attempt + 1}/{max_retries})")

                # 응답 텍스트 정리 (마크다운 제거)
                cleaned_response_text = response.text.strip().replace("```json", "").replace("```", "")
                
                # JSON 파싱
                raw_result = json.loads(cleaned_response_text)

                # 5. Pydantic 모델로 결과 검증
                validated_result = AnalysisResult.model_validate(raw_result)
                analysis_result = validated_result.model_dump()

                last_exception = None # 성공 시 예외 없음
                break  # 성공 시 재시도 루프 탈출

            except (ValidationError, json.JSONDecodeError) as e:
                last_exception = e
                logger.warning(f"유효성 검사 또는 JSON 파싱 오류 발생 (시도 {attempt + 1}): {str(e)}")
                
                if attempt < max_retries - 1:
                    # 재시도를 위한 오류 수정 프롬프트 추가
                    retry_prompt = (
                        "\n\n[오류 수정 요청]\n\n"
                        "이전 생성 시도에서 다음과 같은 유효성 검사 오류가 발생했습니다.\n\n"
                        f"{e}\n\n"
                        "이 오류를 반드시 수정하여, 제공된 JSON 스키마를 완벽하게 준수하는 결과물을 다시 생성해 주세요."
                    )
                    final_contents.append(retry_prompt)
                else:
                    logger.error(f"최대 재시도 횟수({max_retries})에 도달하여 분석을 최종 실패 처리합니다.")

        # 재시도 후에도 예외가 남아있으면 최종 실패로 처리
        if last_exception:
            raise last_exception

    except Exception as e:
        logger.critical(f"종합 분석 프로세스 중 심각한 오류 발생: {str(e)}", exc_info=True)
        analysis_result = None # 실패 시 None 반환
        
    return analysis_result
