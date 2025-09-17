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
            self.exams = self.client.get_collection(name="exam_bank", embedding_function=self.embed)
            print("기존 exam_bank 컬렉션을 찾았습니다.")
        except Exception:
            # 컬렉션이 없으면 새로 생성
            try:
                self.exams = self.client.create_collection(
                    name="exam_bank", embedding_function=self.embed, metadata={"hnsw:space": "cosine"}
                )
                print("새로운 exam_bank 컬렉션을 생성했습니다.")
            except Exception as e:
                print(f"컬렉션 생성 중 오류 발생: {e}")
                # 기존 컬렉션을 삭제하고 다시 생성 시도
                try:
                    self.client.delete_collection(name="exam_bank")
                    self.exams = self.client.create_collection(
                        name="exam_bank", embedding_function=self.embed, metadata={"hnsw:space": "cosine"}
                    )
                    print("기존 컬렉션을 삭제하고 새로운 exam_bank 컬렉션을 생성했습니다.")
                except Exception as e2:
                    print(f"컬렉션 재생성 중 오류 발생: {e2}")
                    raise e2

    def reset_exam_bank(self):
        """exam_bank 컬렉션을 완전히 초기화 (삭제 후 재생성)"""
        try:
            self.client.delete_collection(name="exam_bank")
        except Exception:
            # 존재하지 않거나 삭제 실패 시에도 계속 진행 (재생성 시도)
            pass
        # 동일한 임베딩 함수로 빈 컬렉션 재생성
        self.exams = self.client.create_collection(
            name="exam_bank", embedding_function=self.embed, metadata={"hnsw:space": "cosine"}
        )

    def _export_all_items(self, page_size: int = 500) -> list[dict]:
        """현재 컬렉션의 모든 문서를 ids/text/meta 형태로 추출"""
        try:
            total = self.exams.count()
        except Exception:
            total = 0
        if not total:
            return []

        items: list[dict] = []
        offset = 0
        while offset < total:
            limit = min(page_size, total - offset)
            res = self.exams.get(limit=limit, offset=offset, include=["documents", "metadatas"])
            ids = res.get("ids") or []
            docs = res.get("documents") or []
            metas = res.get("metadatas") or []

            # Chroma get()은 평탄 리스트를 반환(중첩 아님)
            for i in range(len(ids)):
                items.append({
                    "id": ids[i],
                    "text": docs[i] if i < len(docs) else "",
                    "meta": metas[i] if i < len(metas) else {},
                })
            if not ids:
                break
            offset += len(ids)
        return items

    def migrate_exam_bank_reembed(self, page_size: int = 500, upsert_batch: int = 500) -> int:
        """임베딩 차원 변경 시: 기존 문서를 보존하여 새 임베딩으로 재업서트"""
        # 1) 기존 문서 내보내기
        items = self._export_all_items(page_size=page_size)
        # 2) 리셋(새 임베딩/메트릭으로 재생성)
        self.reset_exam_bank()
        # 3) 배치 업서트
        if not items:
            return 0
        total = 0
        for i in range(0, len(items), upsert_batch):
            batch = items[i:i+upsert_batch]
            self.upsert_exam_bank(batch)
            total += len(batch)
        return total

    def stats_meta(self, keys: list[str] | None = None, page_size: int = 1000) -> dict:
        """메타 필드 분포와 전체 문서 수를 집계"""
        keys = keys or ["company_id", "job_id", "interview_type"]
        counts: dict[str, dict[str, int]] = {k: {} for k in keys}
        try:
            total = self.exams.count()
        except Exception:
            total = 0
        offset = 0
        while offset < total:
            limit = min(page_size, total - offset)
            res = self.exams.get(limit=limit, offset=offset, include=["metadatas"])
            metas = res.get("metadatas") or []
            for meta in metas:
                for k in keys:
                    v = meta.get(k)
                    if v is None:
                        v = "<none>"
                    v = str(v)
                    bucket = counts[k]
                    bucket[v] = bucket.get(v, 0) + 1
            offset += len(metas)
            if not metas:
                break
        return {"count": total, "meta_counts": counts}

    @staticmethod
    def _build_where(filters: dict | None):
        if not filters:
            return None
        clauses = []
        for k, v in filters.items():
            # job_id는 특정 직무와 "common" 둘 다 허용
            if k == "job_id" and isinstance(v, str):
                clauses.append({k: {"$in": [v, "common"]}})
            elif k == "interview_type":
                # 메타데이터가 문자열("0"/"1") 또는 정수(0/1)로 저장된 경우 모두 매칭
                try:
                    vi = int(v)
                except Exception:
                    vi = None
                # $in은 동일 타입 리스트만 허용 → $or로 동형 비교 두 개 구성
                if vi is not None:
                    clauses.append({"$or": [{k: {"$eq": vi}}, {k: {"$eq": str(vi)}}]})
                else:
                    clauses.append({k: {"$eq": str(v)}})
            elif k == "free":
                # free 플래그(0/1)도 문자열/정수 혼합 저장 가능성 대응
                try:
                    vi = int(v)
                except Exception:
                    vi = None
                if vi is not None:
                    clauses.append({"$or": [{k: {"$eq": vi}}, {k: {"$eq": str(vi)}}]})
                else:
                    clauses.append({k: {"$eq": str(v)}})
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
        meta 예: {"company_id":"acme","interview_type":"0","competency":"문제해결"}
        """
        self.exams.upsert(
            ids=[it["id"] for it in items],
            documents=[it["text"] for it in items],
            metadatas=[it.get("meta", {}) for it in items],
        )

    # ✅ 기출 검색
    def search_exam_bank(self, query: str, filters: dict, k: int):
        where = self._build_where(filters)
        res = self.exams.query(
            query_texts=[query],
            n_results=k,
            where=where,
            include=["documents", "metadatas", "distances"],
        )

        ids_list = res.get("ids") or []
        if not ids_list or not ids_list[0]:
            return []

        docs_list = res.get("documents") or [[]]
        metas_list = res.get("metadatas") or [[]]
        dists_list = res.get("distances") or [[]]

        return [
            {
                "id": ids_list[0][i],
                "text": docs_list[0][i],
                "meta": metas_list[0][i],
                "distance": dists_list[0][i],  # cosine distance (0 가까울수록 유사)
            }
            for i in range(len(ids_list[0]))
        ]

    # ✅ free=1 기출을 간편히 가져오기
    def get_free_questions(self, company_id: str, job_id: str, interview_type: int, k: int = 2) -> list[dict]:
        base_filters = {"company_id": company_id, "job_id": job_id, "interview_type": int(interview_type), "free": 1}
        # 점진적 완화: 회사+직무+유형 → 회사+유형 → 회사만 → free만
        filter_candidates = [
            base_filters,
            {"company_id": company_id, "interview_type": int(interview_type), "free": 1},
            {"company_id": company_id, "free": 1},
            {"free": 1},
        ]
        queries = ["질문", "상황", "경험", "가치관"]
        pool: dict[str, dict] = {}
        for f in filter_candidates:
            for q in queries:
                try:
                    hits = self.search_exam_bank(query=q, filters=f, k=max(k * 3, 6))
                except Exception:
                    hits = []
                for h in hits:
                    if h["id"] not in pool:
                        pool[h["id"]] = h
                if len(pool) >= k:
                    break
            if len(pool) >= k:
                break
        uniq = list(pool.values())
        uniq.sort(key=lambda x: x.get("distance", 1.0))
        return uniq[:k]

    # ✅ 스타일 예시용 샘플 텍스트 추출 (free 제외 가능)
    def get_style_examples(self, company_id: str, job_id: str, interview_type: int, k: int = 5, exclude_free: bool = True) -> list[str]:
        filters = {"company_id": company_id, "job_id": job_id, "interview_type": int(interview_type)}
        if exclude_free:
            filters["free"] = 0
        queries = ["기술", "경험", "문제해결", "협업"]
        pool: list[str] = []
        seen: set[str] = set()
        for q in queries:
            try:
                hits = self.search_exam_bank(query=q, filters=filters, k=max(k, 5))
            except Exception:
                hits = []
            for h in hits:
                t = (h.get("text") or "").strip()
                if t and t not in seen:
                    seen.add(t)
                    pool.append(t)
                if len(pool) >= k:
                    break
            if len(pool) >= k:
                break
        return pool[:k]
    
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
    
    
