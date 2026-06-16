/**
 * API Response Types
 * Centralized type definitions for all API responses
 */

// ─── Generic API Response ───────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  status: string;
  message?: string;
}

export interface ApiErrorResponse {
  detail: string;
  status_code: number;
  timestamp?: string;
}

// ─── Items ──────────────────────────────────────────────────────────

export interface ItemResponse {
  id: string;
  title: string;
  content_type: string;
  source_path?: string;
  extracted_text?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  size?: number;
  chunks?: ChunkResponse[];
  tags?: TagResponse[];
}

/** Backend /api/items returns a plain array, not a wrapper object. */
export type ItemListResponse = ItemResponse[];

export interface ChunkResponse {
  id: string;
  content: string;
  chunk_index: number;
  item_id: string;
}

// ─── Tags ───────────────────────────────────────────────────────────

export interface TagResponse {
  id: string;
  name: string;
  color: string;
  count: number;
}

export interface TagSuggestion {
  name: string;
  confidence: number;
}

// ─── Ingest ─────────────────────────────────────────────────────────

export interface IngestResponse {
  id: string;
  title: string;
  content_type: string;
  status: string;
  created_at: string;
  entities_extracted: boolean;
}

export interface BatchIngestResponse {
  results: IngestResponse[];
  total: number;
  succeeded: number;
  failed: number;
}

// ─── Chat ───────────────────────────────────────────────────────────

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface ChatRequest {
  message: string;
  use_rag?: boolean;
  n_results?: number;
  history?: ChatMessage[];
  stream?: boolean;
}

export interface ChatResponse {
  response: string;
  sources: SearchSource[];
  conversation_id?: string;
}

export interface StreamChunk {
  type: "content" | "sources" | "done" | "error";
  data: string | SearchSource[];
}

export interface SearchSource {
  id: string;
  text: string;
  metadata: SourceMetadata;
  score: number;
  score_source?: string;
  confidence?: string;
  related_entities?: RelatedEntityRef[];
}

export interface RelatedEntityRef {
  id: string;
  title: string;
  entity: string;
}

export interface SourceMetadata {
  source?: string;
  title?: string;
  content_type?: string;
  page?: number;
  chunk_index?: number;
  item_id?: string;
}

/** Full response from POST /api/search — matches backend SearchResponse model. */
export interface SearchResponse {
  results: SearchSource[];
  total_results: number;
  offset: number;
  limit: number;
  has_more: boolean;
  search_mode: string;
  index_status: {
    loaded: boolean;
    total_chunks: number;
    loaded_chunks: number;
  };
}

// ─── Graph ──────────────────────────────────────────────────────────

export interface GraphNode {
  id: string;
  label: string;
  type: string;
  properties?: Record<string, unknown>;
}

export interface GraphEdge {
  source: string;
  target: string;
  label?: string;
  weight?: number;
}

export interface GraphResponse {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

// ─── Insights ────────────────────────────────────────────────────────

export interface InsightsSummary {
  total_items: number;
  total_tags: number;
  content_type_distribution: Record<string, number>;
  items_this_week: number;
  items_this_month: number;
}

export interface InsightsGap {
  topic: string;
  description: string;
  relevance: number;
  suggested_sources?: string[];
}

export interface InsightsRecommendation {
  topic: string;
  reason: string;
  related_items: string[];
}

// ─── Settings ───────────────────────────────────────────────────────

export interface SettingsResponse {
  theme: string;
  language: string;
  auto_sync: boolean;
  embedding_model: string;
  llm_model: string;
  max_rag_results: number;
}

// ─── Health ─────────────────────────────────────────────────────────

export interface HealthResponse {
  status: string;
  version: string;
  service: string;
  uptime?: number;
  database?: string;
  embedding_model?: string;
}
