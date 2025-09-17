#!/usr/bin/env python3
"""
Gemini API 연결 테스트 스크립트
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from services.llm_gemini import GeminiLLM

def test_gemini_connection():
    try:
        print("Gemini API 연결 테스트 시작...")
        
        # GeminiLLM 인스턴스 생성
        llm = GeminiLLM()
        print("✓ GeminiLLM 인스턴스 생성 성공")
        
        # 간단한 테스트 호출
        test_prompt = "안녕하세요. 간단한 인사말을 해주세요."
        response = llm._call(test_prompt)
        print(f"✓ API 호출 성공: {response[:100]}...")
        
        return True
        
    except Exception as e:
        print(f"✗ 오류 발생: {e}")
        return False

if __name__ == "__main__":
    success = test_gemini_connection()
    if success:
        print("\n🎉 Gemini API 연결 테스트 성공!")
    else:
        print("\n❌ Gemini API 연결 테스트 실패!")
        sys.exit(1)
