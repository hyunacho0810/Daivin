# 🧩 RAG (Retrieval-Augmented Generation)

**RAG**란 사용자의 질문에 대한 답변을 미리 저장된 정보들(**Knowledge**)에서 찾고(Retrieve),  
그 내용을 합쳐서(Augmented) LLM으로 답변을 생성하는 방법입니다.  

LLM의 성능이 높아지더라도 **외부 Knowledge 구축**과 **Retrieval**이 중요하며,  
이를 잘 설계하는 것이 핵심입니다.

---

## 📚 Knowledge Base (KB)

- 검색을 위한 **데이터베이스(Database)**  
- Knowledge(지식)가 저장된 저장소  
- KB를 잘 구축해야 **Retrieval 성능**이 향상됨  

---

## 🔍 Retriever

- 사용자 질문에 적합한 정보를 검색하는 모듈  
- 질문을 **벡터화(Embedding)** 하여 **Vector Store**에 저장된 문서와 **유사도 검사**  
- 유사도가 높은 자료를 **Top-K** 순위로 Ranking 후 가져옴  

---

# ⚙️ RAG Pipeline

RAG는 크게 **지식 구축 단계(Preprocessing)** 와  
**질의 응답 단계(Query Processing)** 로 나눌 수 있습니다.  

---

## 1. Document Loading  
- **입력 소스**: PDF, TXT, CSV, HTML, DB, API, 크롤링 데이터 등 다양한 형태  
- **목표**: 비정형 데이터를 **통합**하여 가공 가능한 상태로 불러오기  

---

## 2. Text Splitting  
- 긴 문서를 검색 효율성을 위해 작은 단위(**Chunk**)로 분할  
- 일반적으로 **토큰 단위**(예: 512~1000 토큰)로 잘라서 저장  
- **Sliding Window 기법**을 적용하여 문맥 손실 최소화  

---

## 3. Embedding  
- 문서의 Chunk를 **벡터 공간**에 매핑  
- Embedding 모델 (예: Sentence-BERT, OpenAI Embeddings, KoSimCSE 등) 사용  
- 같은 의미를 가진 문장은 **가까운 벡터 공간**에 위치  

---

## 4. Vector Store (= Indexing)  
- 임베딩 벡터를 저장하고 빠르게 검색할 수 있도록 최적화  
- 일반적으로 **Faiss, Pinecone, Weaviate, Milvus, Chroma** 등이 사용됨  
- 벡터 저장 시 **메타데이터(출처, 문서 제목, 태그 등)**도 함께 저장하여  
  추후 결과 필터링 가능  

---

## 5. Retrieving  
- 사용자의 질문을 임베딩 → Vector Store에서 **Top-K 유사 문서** 검색  
- 단순 유사도 검색 외에도 **Ranking 알고리즘**(BM25, Hybrid Search) 병행 가능  
- 필요 시 **Re-ranking**(Cross-Encoder 등) 적용하여 품질 개선  

---

## 6. Generating (LLM 응답 생성)  
- 검색된 문서(Top-K)를 LLM에 **컨텍스트로 주입**  
- Prompt 구조 예시:
    ```
    사용자 질문: {Question}
    관련 문서: {Retrieved Chunks}
    → 답변을 생성하라.
    ```

- 최종적으로 LLM이 **지식 기반 답변**을 생성  

---

# 📊 전체 흐름 요약

1. **Preprocessing (사전 준비)**  
 - 문서 수집 → 분할 → 임베딩 → Vector Store 저장  

2. **Query Processing (실시간 질의 처리)**  
 - 사용자 질문 → 임베딩 → 유사 문서 검색 → LLM에 전달 → 답변 생성  

---

## ✅ RAG의 장점
- **Hallucination(환각)** 문제 감소  
- **최신 정보 반영** 가능  
- **정확성 및 신뢰성** 향상  
- 도메인 특화 Q&A 시스템 구현 용이  

---
