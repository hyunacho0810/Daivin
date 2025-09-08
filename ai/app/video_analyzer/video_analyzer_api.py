import os
import time
import json
from dotenv import load_dotenv

# LangChain 없이 Google SDK만 사용
import google.generativeai as genai

# .env 파일에서 API 키를 로드합니다.
load_dotenv()

# --- 1. 비디오 업로드 함수 (이전과 동일) ---
def upload_video_to_gemini(video_path, mime_type="video/mp4"):
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        print("오류: GOOGLE_API_KEY 환경 변수를 설정해주세요.")
        return None
    genai.configure(api_key=api_key)

    print(f"'{video_path}' 파일을 업로드하는 중입니다...")
    try:
        video_file = genai.upload_file(path=video_path, mime_type=mime_type)
        while video_file.state.name == "PROCESSING":
            print("파일 처리 중... 잠시 기다려 주세요.")
            time.sleep(5)
            video_file = genai.get_file(video_file.name)
        if video_file.state.name == "FAILED":
            raise Exception("영상 파일 처리 중 오류가 발생했습니다.")
        print(f"파일 업로드 완료: {video_file.name}")
        return video_file
    except Exception as e:
        print(f"파일 업로드 중 오류 발생: {e}")
        return None

# --- 2. 마스터 프롬프트 (이전과 동일, 약간의 수정) ---
# JSON 형식을 명시하기 위해 프롬프트 앞부분을 조금 더 명확하게 수정
MASTER_PROMPT = """
당신은 최고의 HR 전문가이자 커뮤니케이션 코치입니다. 당신의 임무는 면접 질문에 답변하는 지원자의 영상을 보고, 종합적이고 구체적인 피드백을 제공하는 것입니다.
반드시 다음 JSON 스키마에 맞춰 한국어로 응답을 생성해주세요. 다른 설명은 추가하지 마세요.

[분석 대상]
1. 면접 질문: "{interview_question}"
2. 지원자 답변 영상

[출력 JSON 스키마]
{{
  "overallScore": {{"score": "0-100 정수", "summary": "총평"}},
  "feedback": {{
    "strengths": [{{"emoji": "👍", "title": "칭찬 제목", "content": "칭찬 내용"}}],
    "weaknesses": [{{"emoji": "👀", "title": "개선점 제목", "content": "개선점 내용"}}]
  }},
  "detailedAnalysis": {{
    "transcript": "답변 텍스트 변환 내용",
    "contentClarity": {{"score": "0-100 정수", "feedback": "내용 명확성 피드백"}},
    "confidence": {{"score": "0-100 정수", "feedback": "자신감 피드백"}},
    "facialExpression": {{"score": "0-100 정수", "feedback": "표정 피드백"}}
  }},
  "modelAnswer": {{"title": "이렇게 답변하면 좋아요!", "content": "모범 답안 제시"}}
}}
"""

# --- 3. (변경) SDK를 직접 사용하여 영상 분석 ---
def analyze_interview_video_sdk(video_path, question):
    # 비디오 업로드
    video_file_object = upload_video_to_gemini(video_path)
    if not video_file_object:
        return

    # Gemini 모델 초기화
    model = genai.GenerativeModel('gemini-2.5-flash')

    # 프롬프트 포맷팅
    prompt = MASTER_PROMPT.format(interview_question=question)

    # 모델에 전달할 콘텐츠 구성 (프롬프트 텍스트 + 업로드된 비디오 파일)
    contents = [prompt, video_file_object]

    print("\nGemini API로 영상 분석을 요청합니다...")

    try:
        # 모델 호출 (LangChain의 invoke 대신 generate_content 사용)
        response = model.generate_content(contents)
        
        # (변경) 응답 텍스트를 직접 JSON으로 파싱
        # LangChain의 JsonOutputParser가 하던 역할을 직접 수행
        # 때로는 모델 응답 앞뒤에 ```json ... ``` 같은 마크다운이 붙을 수 있어 제거 로직 추가
        cleaned_response_text = response.text.strip().replace("```json", "").replace("```", "")
        analysis_result = json.loads(cleaned_response_text)

        print("\n--- 분석 결과 (JSON) ---")
        print(json.dumps(analysis_result, indent=2, ensure_ascii=False))

        # 사용한 파일 삭제
        genai.delete_file(video_file_object.name)
        print(f"\n분석에 사용된 파일({video_file_object.name})을 삭제했습니다.")

        return analysis_result

    except Exception as e:
        print(f"\nAPI 호출 또는 결과 파싱 중 오류가 발생했습니다: {e}")
        # 오류 발생 시 모델의 원본 응답을 확인하면 디버깅에 도움이 됩니다.
        # if 'response' in locals():
        #     print("모델 원본 응답:", response.text)
        return None


if __name__ == "__main__":
    VIDEO_FILE_PATH = "data/demo.mp4"
    INTERVIEW_QUESTION = "면접 팁에 대해서 설명해주세요."
    
    analyze_interview_video_sdk(VIDEO_FILE_PATH, INTERVIEW_QUESTION)