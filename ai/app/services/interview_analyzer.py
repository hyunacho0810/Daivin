# 표준 라이브러리
import json
import logging
import os
import time
from typing import Any, Dict


# 서드파티 라이브러리
import google.generativeai as genai
from dotenv import load_dotenv
from google.api_core.exceptions import ResourceExhausted
from pydantic import ValidationError
from app.config import settings
from app.services.api_key_pool import ApiKeyPool


# 내부 애플리케이션 임포트
from app.prompts.general_prompt import GENERAL_PROMPT
from app.prompts.personality_prompt import PERSONALITY_PROMPT, PERSONALITY_SYSTEM_PROMPT
from app.prompts.technical_prompt import TECHNICAL_PROMPT, TECHNICAL_SYSTEM_PROMPT
from app.schemas.analysis_result_schema import AnalysisResult

# .env 파일에서 환경 변수 로드
load_dotenv()

# 로거 설정
logger = logging.getLogger(__name__) 

def upload_video_to_gemini(video_path: str):
    """로컬 비디오 파일을 Gemini API에 업로드하고 처리 상태를 확인합니다. 실패 시 최대 3회까지 재시도합니다."""
    # API 키 확인
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        logger.critical("GOOGLE_API_KEY 환경 변수가 설정되지 않았습니다.")
        return None
    genai.configure(api_key=api_key)

    max_retries = 3
    last_exception = None

    for attempt in range(1, max_retries + 1):
        try:
            logger.debug(f"Gemini에 파일 업로드 시작 (시도 {attempt}/{max_retries}): {video_path}")
            video_file = genai.upload_file(path=video_path)

            # 파일 처리 상태 확인 (폴링 방식)
            while video_file.state.name == "PROCESSING":
                logger.debug(f"Gemini 파일 처리 중: {video_file.name}")
                time.sleep(5)  # 5초 대기 후 다시 확인
                video_file = genai.get_file(video_file.name)

            # 처리 실패 시 예외 발생
            if video_file.state.name == "FAILED":
                raise ValueError(f"{video_file.name} 파일 처리 실패.")

            logger.debug(f"Gemini 파일 업로드 및 처리 완료: {video_file.name}")
            return video_file

        except Exception as e:
            last_exception = e
            logger.warning(f"파일 업로드 시도 실패 ({attempt}/{max_retries}): {str(e)}", exc_info=True)
            if attempt < max_retries:
                # 간단한 지수 백오프
                backoff_seconds = min(10, 2 ** attempt)
                logger.debug(f"{backoff_seconds}초 후 업로드를 재시도합니다.")
                time.sleep(backoff_seconds)
            else:
                logger.error(f"파일 업로드가 최대 재시도 횟수({max_retries})를 초과하여 실패했습니다.")

    if last_exception:
        logger.error(f"파일 업로드 중 최종 오류: {str(last_exception)}")
    return None


def run_analysis(interview_data: Dict[str, Any]):
    """면접 데이터 전체를 받아 종합 분석을 실행하며, 실패 시 재시도 및 모델 폴백 로직을 포함합니다."""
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

        # 3. 면접 유형에 따라 프롬프트 선택
        interview_type = interview_data.get("interviewType")
        prompt_template = None
        system_prompt_instruction = None

        if interview_type == 0:
            prompt_template = TECHNICAL_PROMPT
            system_prompt_instruction = TECHNICAL_SYSTEM_PROMPT
            logger.info(f"직무 면접(type 0)으로 분석을 시작합니다. 기술 면접 프롬프트를 사용합니다.")
        elif interview_type == 1:
            prompt_template = PERSONALITY_PROMPT
            system_prompt_instruction = PERSONALITY_SYSTEM_PROMPT
            logger.info(f"인성 면접(type 1)으로 분석을 시작합니다. 인성 면접 프롬프트를 사용합니다.")
        else:
            prompt_template = GENERAL_PROMPT
            logger.info(f"일반 면접(type {interview_type})으로 분석을 시작합니다. 일반 프롬프트를 사용합니다.")

        if not prompt_template:
            raise ValueError(f"지원되지 않는 면접 유형입니다: {interview_type}")

        # 4. Gemini API에 전달할 콘텐츠 구성
        job_info = interview_data.get("jobInfo", {})
        company_info = interview_data.get("companyInfo", {})
        output_schema_json = json.dumps(AnalysisResult.model_json_schema(), indent=2, ensure_ascii=False)

        base_prompt_text = prompt_template.format(
            interviewId=interview_data.get("interviewId", "N/A"),
            companyName=company_info.get("companyName", "N/A"),
            companyValues=company_info.get("companyValues", "N/A"),
            jobTitle=job_info.get("jobTitle", "N/A"),
            jobDescription=company_info.get("jobDescription", "N/A"),
            coverLetter=interview_data.get("coverLetter", "N/A"),
            output_schema_json=output_schema_json
        )

        final_contents = [base_prompt_text]
        questions = interview_data.get("questions", [])
        for question, gemini_file in zip(questions, gemini_video_files):
            question_text = f"\n--- 다음 질문과 영상을 분석하세요 ---\n질문 ID: {question['questionId']}\n질문: {question['questionText']}"
            final_contents.append(question_text)
            final_contents.append(gemini_file)

        final_contents.append("\n--- 모든 분석 완료 ---\n지금까지 제공된 모든 질문과 영상 분석 내용을 종합하여, [4. 출력 형식]에 명시된 JSON 스키마에 맞춰 최종 리포트를 생성해 주세요.")

        # 5. Gemini API 호출 (재시도 및 모델 폴백 로직 포함)
        primary_model_name = os.getenv("ANALYZE_PRIMARY")
        fallback_model_name = os.getenv("ANALYZE_SECCONDARY")
        current_model_name = primary_model_name

        # API 키 풀 구성: CSV가 있으면 풀 사용, 없으면 단일 키
        keys_csv = (getattr(settings, "gemini_api_keys_csv", None) or os.getenv("GEMINI_API_KEYS_CSV") or "").strip()
        key_list = [k.strip() for k in keys_csv.split(",") if k.strip()]
        key_pool = ApiKeyPool(key_list) if key_list else None
        
        # Temperature를 낮춰 결과의 일관성을 확보하고, JSON 출력을 강제하여 안정성을 높입니다.
        generation_config = genai.types.GenerationConfig(
            temperature=0.1,
            response_mime_type="application/json",
        )

        max_retries = 3
        last_exception = None

        for attempt in range(max_retries):
            try:
                # 키 선택 및 설정
                if key_pool:
                    api_key = key_pool.get_key()
                    if not api_key:
                        time.sleep(2)
                        raise ResourceExhausted("모든 API 키가 쿨다운 중입니다.")
                    genai.configure(api_key=api_key)
                else:
                    api_key = os.getenv("GOOGLE_API_KEY")
                    genai.configure(api_key=api_key)

                logger.info(f"Gemini API 호출 시도 ({attempt + 1}/{max_retries}) using model: {current_model_name}")
                
                if system_prompt_instruction:
                    model = genai.GenerativeModel(current_model_name, system_instruction=system_prompt_instruction)
                else:
                    model = genai.GenerativeModel(current_model_name)

                response = model.generate_content(
                    final_contents, 
                    generation_config=generation_config,
                    request_options={"timeout": 1800}
                )
                logger.debug(f"Gemini API 호출 성공 ({attempt + 1}/{max_retries})")
                if key_pool and api_key:
                    key_pool.mark_success(api_key)

                raw_result = json.loads(response.text)

                # 모델 출력과 상관없이 interviewId를 원본 payload와 강제 일치시킴
                raw_result["interviewId"] = interview_data.get("interviewId")

                validated_result = AnalysisResult.model_validate(raw_result)
                analysis_result = validated_result.model_dump()

                # 백엔드에서 전달한 질문 ID 순서로 detailedAnalysis.questionId를 강제 일치시킴
                try:
                    input_question_ids = [q.get("questionId") for q in interview_data.get("questions", [])]
                    if isinstance(analysis_result, dict):
                        detailed = analysis_result.get("detailedAnalysis")
                    else:
                        detailed = None
                    if detailed and isinstance(detailed, list):
                        for idx, item in enumerate(detailed):
                            if idx < len(input_question_ids):
                                item["questionId"] = int(input_question_ids[idx]) if input_question_ids[idx] is not None else item.get("questionId")
                except Exception as _:
                    # 강제 정렬 실패해도 전체 분석은 계속 진행
                    pass

                last_exception = None
                break

            except ResourceExhausted as e:
                last_exception = e
                logger.warning(f"모델 '{current_model_name}'에 대한 Quota 초과 오류가 발생했습니다.")
                # 키 회전 시도
                if key_pool and 'quota' in str(e).lower():
                    if api_key:
                        key_pool.mark_quota_error(api_key)
                    # 다음 루프에서 다른 키로 재시도
                    pass
                if current_model_name == primary_model_name:
                    current_model_name = fallback_model_name
                    logger.info(f"Fallback 모델 '{current_model_name}'로 전환하여 재시도합니다.")
                    continue
                else:
                    logger.error("Fallback 모델에서도 Quota 오류가 발생하여 분석을 최종 실패 처리합니다.")
                    break

            except (ValidationError, json.JSONDecodeError) as e:
                last_exception = e
                logger.warning(f"유효성 검사 또는 JSON 파싱 오류 발생 (시도 {attempt + 1}): {str(e)}")
                if attempt < max_retries - 1:
                    retry_prompt = (
                        "\n\n[오류 수정 요청]\n\n"
                        "이전 생성 시도에서 다음과 같은 유효성 검사 오류가 발생했습니다.\n\n"
                        f"{e}\n\n"
                        "이 오류를 반드시 수정하여, 제공된 JSON 스키마를 완벽하게 준수하는 결과물을 다시 생성해 주세요."
                    )
                    final_contents.append(retry_prompt)
                else:
                    logger.error(f"최대 재시도 횟수({max_retries})에 도달하여 분석을 최종 실패 처리합니다.")

        if last_exception:
            raise last_exception

    except Exception as e:
        logger.critical(f"종합 분석 프로세스 중 심각한 오류 발생: {str(e)}", exc_info=True)
        analysis_result = None
        
    return analysis_result

