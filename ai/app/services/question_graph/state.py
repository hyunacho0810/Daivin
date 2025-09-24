from typing import Any, Dict, List, TypedDict

from app.schemas.questions import GenerateReq, GenerateResp, Question


class QGenState(TypedDict, total=False):
    """
    LangGraph 용 질문 생성 상태 컨테이너.

    - 노드 간에 전달되는 모든 입력/중간/출력 값을 담습니다.
    - 가능한 한 JSON 직렬화 가능한 값만 두고, 리소스 객체(예: DB/클라이언트)는 최소화 합니다.
    - 각 필드는 아래 단계에서 채워집니다.
      init → seed → free_pool → rerank → polish → assemble
    """

    # 입력/리소스
    req: GenerateReq                 # 생성 요청(회사/이력/타입 등)
    # vs는 전역 싱글톤(get_vs)로 제공되어 상태에 보관하지 않음

    # 실행 메타/카운트
    trace_id: str                    # 실행 추적용 UUID
    counts: Dict[str, int]           # 단계별 카운트(로깅/디버그)

    # 생성 타겟 개수(초기화 단계에서 확정)
    target_resume: int
    target_general: int
    target_free: int
    target_total: int

    # seed 단계 산출물
    seed_dicts: List[Dict[str, Any]] # LLM 원시 시드(딕셔너리)
    stage1: List[Question]           # 시드 스키마 검증 후 Question 리스트

    # free_pool 단계 산출물
    free_pool: List[Dict[str, Any]]  # 기출 풀(원시 딕셔너리)
    early_free_qs: List[Question]    # 다양성 선별된 free 문항

    # rerank 단계 산출물
    reranked: List[Question]         # MMR 재순위화 결과(최종 후보)

    # polish 단계 산출물
    polish_in: List[Dict[str, Any]]  # 폴리시 입력 페이로드(uid, draft, matched_exam 등)
    polished: List[Dict[str, Any]]   # 폴리시 출력(문장/uid/competency)

    # assemble 단계 산출물
    final_items: List[Question]      # 폴리시 결과를 Question으로 복원
    final_with_extras: List[Question]# 도입/마무리 포함 최종 문항 리스트

    # 최종 응답
    resp: GenerateResp               # API 레이어로 반환될 응답 객체


