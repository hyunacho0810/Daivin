from typing import List, Dict, Any
from pydantic import BaseModel


class ExamUpsertItem(BaseModel):
    id: str
    text: str
    meta: Dict[str, Any] = {}


class UpsertRequest(BaseModel):
    items: List[ExamUpsertItem]


class UpsertResponse(BaseModel):
    upserted: int


class SearchRequest(BaseModel):
    query: str
    k: int = 5
    filters: Dict[str, Any] = {}


class SearchResponseItem(BaseModel):
    id: str
    text: str
    meta: Dict[str, Any]
    distance: float


class StatsResponse(BaseModel):
    count: int
    meta_counts: Dict[str, Dict[str, int]]

