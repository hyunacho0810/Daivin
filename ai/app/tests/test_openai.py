#!/usr/bin/env python3
"""
OpenAI LLM과 임베딩 테스트 스크립트
"""

import os
import sys
import logging

# 현재 디렉토리를 Python 경로에 추가
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from services.llm_provider import get_llm_provider, get_embedding_function
from config import settings

# 로깅 설정
logging.basicConfig(level=logging.INFO)
log = logging.getLogger(__name__)

def test_openai_llm():
    """OpenAI LLM 테스트"""
    print("=" * 50)
    print("OpenAI LLM 테스트 시작")
    print("=" * 50)
    
    try:
        # 설정을 OpenAI로 변경
        original_provider = settings.llm_provider
        settings.llm_provider = "openai"
        
        # OpenAI API 키 확인
        if not settings.openai_api_key:
            print("❌ OPENAI_API_KEY가 설정되지 않았습니다.")
            print("환경변수 또는 .env 파일에 OPENAI_API_KEY를 설정해주세요.")
            return False
        
        # LLM 프로바이더 생성
        llm = get_llm_provider()
        print(f"✓ OpenAI LLM 프로바이더 생성 성공 (모델: {llm.model_name})")
        
        # 간단한 질문 생성 테스트
        interview_type = 0  # 0=직무, 1=인성
        test_resume = "백엔드 개발자로 3년 경력. Spring Boot, Python, AWS 경험 보유."
        test_summary = "백엔드 개발자 채용. Java, Spring Boot, 데이터베이스 설계 역량 필요."
        
        print("\n테스트 질문 생성 중...")
        questions = llm.generate_seed_questions(
            interview_type=interview_type,
            resume_text=test_resume,
            summary_text=test_summary,
            n=3
        )
        
        print(f"✓ {len(questions)}개의 질문 생성 성공:")
        for i, q in enumerate(questions, 1):
            print(f"  {i}. {q['text']} (역량: {q['competency']})")
        
        # 설정 복원
        settings.llm_provider = original_provider
        return True
        
    except Exception as e:
        print(f"❌ OpenAI LLM 테스트 실패: {e}")
        # 설정 복원
        settings.llm_provider = original_provider
        return False

def test_openai_embedding():
    """OpenAI 임베딩 테스트"""
    print("\n" + "=" * 50)
    print("OpenAI 임베딩 테스트 시작")
    print("=" * 50)
    
    try:
        # 설정을 OpenAI로 변경
        original_provider = settings.llm_provider
        settings.llm_provider = "openai"
        
        # OpenAI API 키 확인
        if not settings.openai_api_key:
            print("❌ OPENAI_API_KEY가 설정되지 않았습니다.")
            return False
        
        # 임베딩 함수 생성
        embedding_func = get_embedding_function()
        print(f"✓ OpenAI 임베딩 함수 생성 성공 (모델: {embedding_func.model_name})")
        
        # 테스트 텍스트들
        test_texts = [
            "백엔드 개발자 채용 공고",
            "Spring Boot 경험자 우대",
            "데이터베이스 설계 역량 필요"
        ]
        
        print("\n테스트 텍스트 임베딩 생성 중...")
        embeddings = embedding_func(test_texts)
        
        print(f"✓ {len(embeddings)}개의 임베딩 생성 성공")
        print(f"  - 첫 번째 임베딩 차원: {len(embeddings[0])}")
        print(f"  - 모든 임베딩이 동일한 차원: {all(len(emb) == len(embeddings[0]) for emb in embeddings)}")
        
        # 설정 복원
        settings.llm_provider = original_provider
        return True
        
    except Exception as e:
        print(f"❌ OpenAI 임베딩 테스트 실패: {e}")
        # 설정 복원
        settings.llm_provider = original_provider
        return False

def main():
    """메인 테스트 함수"""
    print("OpenAI 구현 테스트 시작")
    print(f"현재 LLM 프로바이더: {settings.llm_provider}")
    print(f"OpenAI API 키 설정 여부: {'✓' if settings.openai_api_key else '❌'}")
    
    # LLM 테스트
    llm_success = test_openai_llm()
    
    # 임베딩 테스트
    embedding_success = test_openai_embedding()
    
    # 결과 요약
    print("\n" + "=" * 50)
    print("테스트 결과 요약")
    print("=" * 50)
    print(f"OpenAI LLM: {'✓ 성공' if llm_success else '❌ 실패'}")
    print(f"OpenAI 임베딩: {'✓ 성공' if embedding_success else '❌ 실패'}")
    
    if llm_success and embedding_success:
        print("\n🎉 모든 OpenAI 테스트가 성공했습니다!")
        print("\n사용법:")
        print("1. .env 파일에 OPENAI_API_KEY를 설정하세요")
        print("2. config.py에서 llm_provider를 'openai'로 변경하세요")
        print("3. 또는 환경변수 LLM_PROVIDER=openai로 설정하세요")
    else:
        print("\n❌ 일부 테스트가 실패했습니다. API 키 설정을 확인해주세요.")

if __name__ == "__main__":
    main()
