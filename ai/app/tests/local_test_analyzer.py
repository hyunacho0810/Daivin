import os
import time
import json

from dotenv import load_dotenv
import google.generativeai as genai
from typing import Dict, Any
from pydantic import ValidationError

from app.schemas.analysis_result_schema import AnalysisResult

load_dotenv()

# --- 1. Helper Functions (S3 Download, Gemini Upload) ---



def upload_video_to_gemini(video_path: str):
    """로컬 비디오 파일을 Gemini에 업로드합니다."""
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        print("오류: GOOGLE_API_KEY 환경 변수를 설정해주세요.")
        return None
    genai.configure(api_key=api_key)

    print(f"Gemini에 파일 업로드 중: '{video_path}'")
    try:
        video_file = genai.upload_file(path=video_path)
        while video_file.state.name == "PROCESSING":
            print(f"{video_file.name} 처리 중...")
            time.sleep(5)
            video_file = genai.get_file(video_file.name)
        if video_file.state.name == "FAILED":
            raise ValueError(f"{video_file.name} 파일 처리 실패.")
        print(f"파일 업로드 완료: {video_file.name}")
        return video_file
    except Exception as e:
        print(f"파일 업로드 중 오류 발생: {e}")
        return None

# --- 2. New Holistic Master Prompt ---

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
이제부터 당신에게 텍스트와 함께 영상 파일들이 순서대로 제공됩니다. 아래 질문 리스트의 순서와 영상 파일의 순서는 동일합니다. 각 질문에 대한 답변 영상을 개별적으로 그리고 종합적으로 분석해야 합니다.

{questions_list_for_prompt}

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

# --- 3. Main Analysis Logic with Retry Mechanism ---

def run_holistic_analysis(interview_data: Dict[str, Any]):
    """면접 데이터 전체를 받아 종합 분석을 실행하며, 실패 시 재시도 로직을 포함합니다."""
    local_video_paths = []
    gemini_video_files = []
    analysis_result = None
    
    base_prompt_text = ""
    final_contents = []

    try:
        # 1. 모든 비디오 로컬 경로에서 가져오기
        for question in interview_data.get("questions", []):
            local_path = question["videoUrl"]
            if not os.path.exists(local_path):
                raise Exception(f"{local_path} 경로에서 파일을 찾을 수 없습니다.")
            local_video_paths.append(local_path)
        
        # 2. 모든 비디오 Gemini에 업로드
        for path in local_video_paths:
            gemini_file = upload_video_to_gemini(path)
            if not gemini_file:
                raise Exception(f"{path} Gemini 업로드 실패")
            gemini_video_files.append(gemini_file)

        # 3. Holistic 프롬프트 구성 (최초 한 번만 실행)
        job_info = interview_data.get("jobInfo", {})
        company_info = interview_data.get("companyInfo", {})
        questions_list_parts = [f"{i+1}. {q['questionText']}" for i, q in enumerate(interview_data.get("questions", []))]
        questions_list_for_prompt = "\n".join(questions_list_parts)
        output_schema_json = json.dumps(AnalysisResult.model_json_schema(), indent=2, ensure_ascii=False)

        base_prompt_text = PROMPT.format(
            companyName=company_info.get("companyName", "N/A"),
            companyValues=", ".join(company_info.get("companyValues", [])),
            jobTitle=job_info.get("jobTitle", "N/A"),
            requiredSkills=", ".join(job_info.get("requiredSkills", [])),
            jobDescription=company_info.get("jobDescription", "N/A"),
            coverLetter=interview_data.get("coverLetter", "N/A"),
            questions_list_for_prompt=questions_list_for_prompt,
            output_schema_json=output_schema_json
        )
        final_contents = [base_prompt_text] + gemini_video_files

        # 4. Gemini API 호출 (재시도 로직 포함)
        max_retries = 3
        last_exception = None

        for attempt in range(max_retries):
            try:
                print(f"\nGemini API 호출 시도 ({attempt + 1}/{max_retries})...")

                print(final_contents[0])
                
                model = genai.GenerativeModel('gemini-2.5-pro')
                response = model.generate_content(final_contents, request_options={"timeout": 1800})
                
                print(response.text)

                cleaned_response_text = response.text.strip().replace("```json", "").replace("```", "")
                
                raw_result = json.loads(cleaned_response_text)

                # 5. Pydantic 모델로 결과 검증
                validated_result = AnalysisResult.model_validate(raw_result)
                analysis_result = validated_result.model_dump()

                print(f"\n--- 최종 결과 검증 성공 (시도 {attempt + 1}) ---")
                last_exception = None
                break  # 성공 시 루프 탈출

            except (ValidationError, json.JSONDecodeError) as e:
                last_exception = e
                print(f"\n시도 {attempt + 1}에서 유효성 검사 또는 JSON 파싱 오류 발생: {e}")
                
                if attempt < max_retries - 1:
                    # 재시도를 위한 오류 수정 프롬프트 추가
                    retry_prompt = (
                        "\n\n[오류 수정 요청]\n\n"
                        "이전 생성 시도에서 다음과 같은 유효성 검사 오류가 발생했습니다.\n\n"
                        f"{e}\n\n"
                        "이 오류를 반드시 수정하여, 제공된 JSON 스키마를 완벽하게 준수하는 결과물을 다시 생성해 주세요."
                    )
                    # 기존 프롬프트에 오류 수정 요청 추가
                    final_contents[0] += retry_prompt
                    print("오류 수정을 위한 프롬프트를 추가하여 재시도합니다...")
                else:
                    print(f"\n최대 재시도 횟수({max_retries})에 도달했습니다. 분석을 최종 실패 처리합니다.")

        if last_exception:
            raise last_exception

    except Exception as e:
        print(f"\n종합 분석 프로세스 중 심각한 오류 발생: {e}")
        analysis_result = None
    
    finally:
        # 임시 파일 정리 (백엔드에서 처리하므로 여기서는 수행하지 않음)
        print("\n임시 파일 정리는 백엔드에서 처리합니다.")

    return analysis_result
