#app/services/vectorstore
import chromadb
from chromadb.utils import embedding_functions
from app.config import settings
from app.services.llm_provider import get_embedding_function

class ChromaVS:
    def __init__(self):
        
        # 파일 기반 영속 저장
        self.client = chromadb.PersistentClient(path=settings.chroma_persist_dir)

        # 임베딩 - 설정에 따라 적절한 임베딩 함수 사용
        self.embed = get_embedding_function()

        # 컬렉션 준비 - 기존 컬렉션 확인 후 안전하게 생성
        try:
            # 기존 컬렉션이 있는지 확인
            self.exams = self.client.get_collection(name="exam_bank")
            print("기존 exam_bank 컬렉션을 찾았습니다.")
        except Exception:
            # 컬렉션이 없으면 새로 생성
            try:
                self.exams = self.client.create_collection(
                    name="exam_bank", embedding_function=self.embed
                )
                print("새로운 exam_bank 컬렉션을 생성했습니다.")
            except Exception as e:
                print(f"컬렉션 생성 중 오류 발생: {e}")
                # 기존 컬렉션을 삭제하고 다시 생성 시도
                try:
                    self.client.delete_collection(name="exam_bank")
                    self.exams = self.client.create_collection(
                        name="exam_bank", embedding_function=self.embed
                    )
                    print("기존 컬렉션을 삭제하고 새로운 exam_bank 컬렉션을 생성했습니다.")
                except Exception as e2:
                    print(f"컬렉션 재생성 중 오류 발생: {e2}")
                    raise e2

    @staticmethod
    def _build_where(filters: dict | None):
        if not filters:
            return None
        clauses = []
        for k, v in filters.items():
            # job_id는 특정 직무와 "common" 둘 다 허용
            if k == "job_id" and isinstance(v, str):
                clauses.append({k: {"$in": [v, "common"]}})
            else:
                clauses.append({k: {"$eq": v}})
        if len(clauses) == 1:
            return clauses[0]        # 연산자 하나만 허용 → 단일 조건은 그대로 리턴
        return {"$and": clauses}     # 여러 조건은 $and로 묶기

    # ✅ 질문 간 유사도 계산을 위한 임베딩 함수
    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        # SentenceTransformerEmbeddingFunction은 list[str] -> list[list[float]]
        return self.embed(texts)

     # ✅ 기출 업서트
    def upsert_exam_bank(self, items):
        """
        items: List[{"id": str, "text": str, "meta": dict}]
        meta 예: {"company_id":"acme","job_id":"backend","panel":"직무","competency":"문제해결"}
        """
        self.exams.upsert(
            ids=[it["id"] for it in items],
            documents=[it["text"] for it in items],
            metadatas=[it.get("meta", {}) for it in items],
        )

    # ✅ 기출 검색
    def search_exam_bank(self, query: str, filters: dict, k: int):
        where = self._build_where(filters)
        res = self.exams.query(query_texts=[query], n_results=k, where=where)
        return [
            {
                "id": res["ids"][0][i],
                "text": res["documents"][0][i],
                "meta": res["metadatas"][0][i],
                "distance": res["distances"][0][i],  # cosine distance (0 가까울수록 유사)
            }
            for i in range(len(res["ids"][0]))
        ]
    
    def get_exam_by_id(self, exam_id: str):
        res = self.exams.get(ids=[exam_id])
        if not res:
            return None

        ids = res.get("ids") or []
        docs = res.get("documents") or []
        metas = res.get("metadatas") or []

        # 리스트가 중첩되어 있으면 한 단계 평탄화
        if ids and isinstance(ids[0], list):
            ids = ids[0]
            docs = docs[0] if docs and isinstance(docs[0], list) else docs
            metas = metas[0] if metas and isinstance(metas[0], list) else metas

        # 이제 단일 리스트라고 가정
        if not ids:
            return None

        id0 = ids[0] if isinstance(ids, list) else ids
        text0 = docs[0] if isinstance(docs, list) and docs else ""
        meta0 = metas[0] if isinstance(metas, list) and metas else {}

        return {"id": id0, "text": text0, "meta": meta0}
    
    
