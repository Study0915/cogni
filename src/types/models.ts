/**
 * Data Model Types
 * Core domain models used across the application
 */

// ─── Knowledge Item ─────────────────────────────────────────────────

export type ContentType =
  | "pdf"
  | "markdown"
  | "code"
  | "image"
  | "audio"
  | "video"
  | "web";

export interface KnowledgeItem {
  id: string;
  title: string;
  content_type: ContentType;
  source_path?: string;
  extracted_text?: string;
  metadata?: KnowledgeMetadata;
  created_at: string;
  updated_at?: string;
  size?: number;
}

export interface KnowledgeMetadata {
  author?: string;
  page_count?: number;
  language?: string;
  keywords?: string[];
  summary?: string;
  [key: string]: unknown;
}

// ─── Tag ────────────────────────────────────────────────────────────

export interface Tag {
  id: string;
  name: string;
  color: string;
  count: number;
  description?: string;
}

// ─── Chunk ──────────────────────────────────────────────────────────

export interface Chunk {
  id: string;
  content: string;
  chunk_index: number;
  item_id: string;
  embedding?: number[];
}

// ─── Search ─────────────────────────────────────────────────────────

export interface SearchResult {
  id: string;
  text: string;
  metadata: SearchMetadata;
  score: number;
}

export interface SearchMetadata {
  source?: string;
  title?: string;
  content_type?: ContentType;
  page?: number;
  chunk_index?: number;
}

export interface SearchHistoryItem {
  query: string;
  timestamp: number;
}

export interface RelatedEntity {
  id: string;
  title: string;
  entity: string;
}

export interface IndexStatus {
  loaded: boolean;
  total_chunks: number;
  loaded_chunks: number;
}

// ─── Chat ───────────────────────────────────────────────────────────

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  sources?: SearchResult[];
  timestamp: Date;
}

// ─── Graph ──────────────────────────────────────────────────────────

export interface GraphNode {
  id: string;
  label: string;
  type: "entity" | "concept" | "document" | "tag";
  properties?: Record<string, unknown>;
}

export interface GraphEdge {
  source: string;
  target: string;
  label?: string;
  weight?: number;
  type?: "related" | "contains" | "references" | "tagged";
}

// ─── Insights ───────────────────────────────────────────────────────

export interface KnowledgeInsight {
  type: "gap" | "trend" | "recommendation";
  topic: string;
  description: string;
  relevance: number;
  suggested_sources?: string[];
  related_items?: string[];
}
