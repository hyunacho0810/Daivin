from fastapi import APIRouter, HTTPException, Request, Depends
from app.schemas.vector import UpsertRequest, UpsertResponse, SearchRequest, SearchResponseItem, StatsResponse
from app.services.vector_store import ChromaVS


router = APIRouter(prefix="/v1/vector", tags=["vector"])


def get_vs(request: Request) -> ChromaVS:
    vs = getattr(request.app.state, "vs", None)
    if vs is None:
        # 안전장치: 누락 시 즉시 생성해 서비스 다운을 방지
        vs = ChromaVS()
        request.app.state.vs = vs
    return vs


@router.post("/upsert", response_model=UpsertResponse)
def upsert_items(req: UpsertRequest, vs: ChromaVS = Depends(get_vs)):
    try:
        if not req.items:
            raise HTTPException(status_code=400, detail="items 비어 있음")

        items = [
            {"id": it.id, "text": it.text, "meta": it.meta}
            for it in req.items
        ]
        vs.upsert_exam_bank(items)
        return UpsertResponse(upserted=len(items))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/reset")
def reset_vector_db(vs: ChromaVS = Depends(get_vs)):
    try:
        vs.reset_exam_bank()
        return {"status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/migrate")
def migrate_vector_db(vs: ChromaVS = Depends(get_vs)):
    """기존 문서를 보존하며 새 임베딩 차원으로 재임베딩/재업서트"""
    try:
        migrated = vs.migrate_exam_bank_reembed()
        return {"status": "ok", "migrated": migrated}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/stats", response_model=StatsResponse)
def get_vector_stats(vs: ChromaVS = Depends(get_vs)):
    try:
        return vs.stats_meta()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/search", response_model=list[SearchResponseItem])
def search_vector(req: SearchRequest, vs: ChromaVS = Depends(get_vs)):
    try:
        hits = vs.search_exam_bank(query=req.query, filters=req.filters or {}, k=req.k)
        # 최고 유사도 순으로 정렬
        hits.sort(key=lambda x: x["distance"], reverse=False)
        return [SearchResponseItem(**h) for h in hits]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

