"""
Unified retriever singleton shared by search and chat APIs
"""

from typing import List, Dict, Optional
from .retriever import Retriever


def normalize_score(score: float, source: str) -> Dict:
    """Normalize score to 0-100 range with source and confidence"""
    if source == "chromadb":
        normalized = max(0, min(100, (1 - score) * 100))
    elif source == "simple_vector":
        normalized = max(0, min(100, score * 100))
    elif source == "text_fallback":
        normalized = max(0, min(100, score * 100))
    else:
        normalized = max(0, min(100, score * 100))

    return {
        "score": round(normalized, 1),
        "source": source,
        "confidence": "high" if normalized >= 70 else "medium" if normalized >= 40 else "low"
    }


class UnifiedRetriever:
    """Singleton retriever for search and chat"""
    _instance = None

    @classmethod
    def get_instance(cls) -> 'UnifiedRetriever':
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    @classmethod
    def reset_instance(cls):
        """Reset singleton (for testing)"""
        cls._instance = None

    def __init__(self):
        from .embedder import LocalEmbedder
        embedder = LocalEmbedder()
        self._retriever = Retriever(embedder=embedder)
        self._loaded = False

    @property
    def embedder(self):
        return self._retriever.embedder

    @property
    def vector_store(self):
        return self._retriever.vector_store

    def ensure_loaded(self, db_session=None):
        """Lazy-load chunks from database on first search"""
        if self._loaded:
            return
        if db_session is not None:
            self._load_from_db(db_session)

    def _load_from_db(self, db):
        """Load chunks from SQLite into the retriever. Sets _loaded=True on success."""
        try:
            from ..db.models import KnowledgeItem, Chunk
            from ..core.config import settings
            chunks = db.query(Chunk).limit(settings.MAX_CHUNKS_LOAD).all()
            if chunks:
                # Batch-fetch all related items
                item_ids = {c.item_id for c in chunks}
                items = db.query(KnowledgeItem).filter(KnowledgeItem.id.in_(item_ids)).all()
                items_map = {i.id: i for i in items}

                documents = []
                for chunk in chunks:
                    item = items_map.get(chunk.item_id)
                    documents.append({
                        "id": chunk.embedding_id or f"{chunk.item_id}:{chunk.chunk_index}",
                        "text": chunk.content,
                        "metadata": {
                            "item_id": chunk.item_id,
                            "title": item.title if item else "Unknown",
                            "content_type": item.content_type.value if item else "unknown",
                            "chunk_index": chunk.chunk_index,
                        }
                    })
                self._retriever.add_documents(documents)
                print(f"UnifiedRetriever: loaded {len(documents)} chunks from DB")
            self._loaded = True
        except Exception as e:
            print(f"UnifiedRetriever: failed to load from DB: {e}")
            # Do NOT set _loaded=True — allow retry on next call

    def search(
        self,
        query: str,
        n_results: int = 10,
        offset: int = 0,
        content_type: Optional[str] = None
    ) -> tuple[List[Dict], int]:
        """Search with optional content_type filter and pagination.

        Returns:
            Tuple of (paged_results, total_matching_count)
        """
        # Fetch enough results to cover offset + page + know if more exist
        fetch_limit = n_results + offset + 1
        if content_type:
            fetch_limit = max(fetch_limit * 3, 50)  # Fetch more for filtering

        all_results = self._retriever.retrieve(query, fetch_limit)

        # Apply content_type filter
        if content_type:
            all_results = [
                r for r in all_results
                if r.get("metadata", {}).get("content_type") == content_type
            ]

        total_count = len(all_results)

        # Apply pagination
        paged = all_results[offset:offset + n_results]
        return paged, total_count

    def add_documents(self, documents: List[Dict]):
        """Add documents to the index"""
        self._retriever.add_documents(documents)

    def delete_document(self, doc_id: str):
        """Delete a document from the index"""
        self._retriever.delete_document(doc_id)

    def get_count(self) -> int:
        """Get number of indexed documents"""
        return self._retriever.get_count()

    def get_related_entities(self, item_id: str, limit: int = 3, db_session=None) -> List[Dict]:
        """Get related items via shared knowledge graph entities (ItemEntityMention)."""
        if db_session is None:
            return []

        try:
            from ..db.models import ItemEntityMention, KnowledgeItem

            # Find entity IDs mentioned in this item
            mentions = db_session.query(ItemEntityMention).filter(
                ItemEntityMention.item_id == item_id
            ).all()
            if not mentions:
                return []

            entity_ids = [m.entity_id for m in mentions]

            # Find other items that share these entities
            related_mentions = (
                db_session.query(ItemEntityMention)
                .filter(ItemEntityMention.entity_id.in_(entity_ids))
                .filter(ItemEntityMention.item_id != item_id)
                .limit(limit * 3)
                .all()
            )

            # Deduplicate by item_id, pick first entity name as label
            seen = set()
            results = []
            for rm in related_mentions:
                if rm.item_id in seen:
                    continue
                seen.add(rm.item_id)
                item = db_session.query(KnowledgeItem).filter(KnowledgeItem.id == rm.item_id).first()
                results.append({
                    "id": rm.item_id,
                    "title": item.title if item else "Unknown",
                    "entity": rm.mention_text or "",
                })
                if len(results) >= limit:
                    break

            return results

        except Exception as e:
            print(f"UnifiedRetriever: get_related_entities error: {e}")
            return []
