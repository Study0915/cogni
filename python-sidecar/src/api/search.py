"""
Search API endpoints - enhanced with pagination, score normalization, and index status
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from ..db.database import get_db
from ..db.models import KnowledgeItem, Chunk, ItemEntityMention
from ..rag.unified_retriever import UnifiedRetriever, normalize_score

router = APIRouter()


class SearchRequest(BaseModel):
    query: str
    n_results: int = 5
    offset: int = 0
    content_type: Optional[str] = None


class IndexStatus(BaseModel):
    loaded: bool
    document_count: int
    backend: str


class RelatedEntity(BaseModel):
    id: str
    title: str
    entity: str


class SearchResult(BaseModel):
    id: str
    text: str
    metadata: Dict
    score: float
    score_source: str = ""
    confidence: str = ""
    related_entities: List[RelatedEntity] = []


class SearchResponse(BaseModel):
    results: List[SearchResult]
    query: str
    total_results: int
    offset: int
    limit: int
    has_more: bool
    index_status: IndexStatus
    search_mode: str


@router.post("/search", response_model=SearchResponse)
async def search_knowledge(
    request: SearchRequest,
    db: Session = Depends(get_db)
):
    """Search knowledge base using vector similarity with pagination and score normalization"""
    try:
        retriever = UnifiedRetriever.get_instance()
        retriever.ensure_loaded(db_session=db)

        # Determine score source based on what backend is in use
        from ..rag.simple_vectorstore import SimpleVectorStore
        if isinstance(retriever.vector_store, SimpleVectorStore):
            score_source = "simple_vector"
        else:
            score_source = "chromadb"

        # Perform search with pagination
        raw_results, total_count = retriever.search(
            query=request.query,
            n_results=request.n_results,
            offset=request.offset,
            content_type=request.content_type,
        )

        # Normalize scores and build results
        search_results = []
        for result in raw_results:
            metadata = result.get("metadata", {})
            raw_score = result.get("score", 0.0)
            normalized = normalize_score(raw_score, score_source)

            item_id = metadata.get("item_id", result.get("id", "").split(":")[0])
            related = retriever.get_related_entities(
                item_id, limit=3, db_session=db
            )

            search_results.append(SearchResult(
                id=result.get("id", ""),
                text=result.get("text", ""),
                metadata=metadata,
                score=normalized["score"],
                score_source=normalized["source"],
                confidence=normalized["confidence"],
                related_entities=related,
            ))

        # Determine if there are more results based on real total
        has_more = (request.offset + request.n_results) < total_count

        index_status = IndexStatus(
            loaded=retriever._loaded,
            document_count=retriever.get_count(),
            backend=score_source,
        )

        return SearchResponse(
            results=search_results,
            query=request.query,
            total_results=total_count,
            offset=request.offset,
            limit=request.n_results,
            has_more=has_more,
            index_status=index_status,
            search_mode="vector",
        )

    except Exception as e:
        print(f"WARNING: Vector search failed ({type(e).__name__}: {e}), falling back to text search")
        # Fallback to database text search
        return _fallback_text_search(request, db)


@router.get("/search/health")
async def search_health():
    """Check search service health"""
    try:
        retriever = UnifiedRetriever.get_instance()
        return {
            "status": "ok",
            "indexed_documents": retriever.get_count(),
            "backend": "vector" if retriever.get_count() > 0 else "database",
            "loaded": retriever._loaded,
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e),
            "backend": "unavailable",
        }


def _compute_text_match_score(query: str, text: str) -> float:
    """Compute a match score between 0.0 and 1.0 based on actual term overlap.

    Uses word-boundary matching to avoid false positives from substring hits
    (e.g., 'ai' matching 'said').
    """
    if not query or not text:
        return 0.0
    query_terms = set(query.lower().split())
    text_words = set(text.lower().split())
    if not query_terms:
        return 0.0
    matched = sum(1 for term in query_terms if term in text_words)
    return matched / len(query_terms)


def _fallback_text_search(request: SearchRequest, db: Session) -> SearchResponse:
    """Fallback to database text search when vector search fails.

    Scores are based on actual query-term overlap with the matched text,
    not hardcoded values.
    """
    try:
        query = f"%{request.query}%"

        # Count total matching chunks (real total, not page size)
        total_chunk_count = db.query(Chunk).filter(Chunk.content.ilike(query)).count()

        # Fetch page of chunks using offset/limit
        chunks = (
            db.query(Chunk)
            .filter(Chunk.content.ilike(query))
            .offset(request.offset)
            .limit(request.n_results)
            .all()
        )

        # Batch-fetch related items to avoid N+1
        item_ids = {c.item_id for c in chunks}
        items_map = {}
        if item_ids:
            items = db.query(KnowledgeItem).filter(KnowledgeItem.id.in_(item_ids)).all()
            items_map = {i.id: i for i in items}

        results = []
        for chunk in chunks:
            item = items_map.get(chunk.item_id)
            raw_score = _compute_text_match_score(request.query, chunk.content)
            normalized = normalize_score(raw_score, "text_fallback")

            # Get related entities via shared knowledge graph
            related = []
            try:
                retriever = UnifiedRetriever.get_instance()
                related = retriever.get_related_entities(
                    chunk.item_id, limit=3, db_session=db
                )
            except Exception:
                pass

            results.append(SearchResult(
                id=chunk.embedding_id or f"{chunk.item_id}:{chunk.chunk_index}",
                text=chunk.content[:500],
                metadata={
                    "item_id": chunk.item_id,
                    "title": item.title if item else "Unknown",
                    "content_type": item.content_type.value if item else "unknown",
                    "chunk_index": chunk.chunk_index,
                },
                score=normalized["score"],
                score_source=normalized["source"],
                confidence=normalized["confidence"],
                related_entities=related,
            ))

        # Also search in item titles if we need more results
        title_item_count = 0
        if len(results) < request.n_results:
            remaining = request.n_results - len(results)
            items = db.query(KnowledgeItem).filter(
                KnowledgeItem.title.ilike(query)
            ).limit(remaining).all()
            title_item_count = len(items)

            for item in items:
                raw_score = _compute_text_match_score(request.query, item.title)
                normalized = normalize_score(raw_score, "text_fallback")
                results.append(SearchResult(
                    id=item.id,
                    text=item.extracted_text[:500] if item.extracted_text else "",
                    metadata={
                        "item_id": item.id,
                        "title": item.title,
                        "content_type": item.content_type.value if item else "unknown",
                    },
                    score=normalized["score"],
                    score_source=normalized["source"],
                    confidence=normalized["confidence"],
                ))

        index_status = IndexStatus(
            loaded=False,
            document_count=0,
            backend="text_fallback",
        )

        # Real total = matching chunks + matching titles (approximation for fallback)
        total_results = total_chunk_count + title_item_count
        has_more = (request.offset + request.n_results) < total_results

        return SearchResponse(
            results=results[:request.n_results],
            query=request.query,
            total_results=total_results,
            offset=request.offset,
            limit=request.n_results,
            has_more=has_more,
            index_status=index_status,
            search_mode="text_fallback",
        )

    except Exception as e:
        print(f"Fallback search error: {e}")
        index_status = IndexStatus(loaded=False, document_count=0, backend="unavailable")
        return SearchResponse(
            results=[],
            query=request.query,
            total_results=0,
            offset=request.offset,
            limit=request.n_results,
            has_more=False,
            index_status=index_status,
            search_mode="error",
        )
