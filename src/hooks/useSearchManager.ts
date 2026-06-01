import { useState, useCallback, useRef, useEffect } from "react";
import { useDebounce } from "./useDebounce";
import { searchCache } from "../utils/cache";
import { API_ENDPOINTS } from "../config/api";
import { post } from "../utils/apiClient";

export interface SearchResult {
  id: string;
  text: string;
  metadata: Record<string, any>;
  score: number;
  score_source?: string;
  confidence?: string;
  related_entities?: RelatedEntity[];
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

export interface SearchFilters {
  contentType?: string;
  limit?: number;
  offset?: number;
}

export interface SearchManager {
  search: (query: string, filters?: SearchFilters) => void;
  cancel: () => void;
  isLoading: boolean;
  results: SearchResult[];
  error: string | null;
  searchMode: string;
  indexStatus: IndexStatus | null;
  hasMore: boolean;
  totalResults: number;
  loadMore: () => void;
}

interface SearchAPIResponse {
  results: SearchResult[];
  search_mode: string;
  index_status: IndexStatus;
  has_more: boolean;
  total_results: number;
  offset: number;
  limit: number;
}

export function useSearchManager(): SearchManager {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchMode, setSearchMode] = useState<string>("vector");
  const [indexStatus, setIndexStatus] = useState<IndexStatus | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [totalResults, setTotalResults] = useState(0);
  const [filters, setFilters] = useState<SearchFilters>({});
  const [offset, setOffset] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const debouncedQuery = useDebounce(query, 300);

  const performSearch = useCallback(
    async (searchQuery: string, searchFilters: SearchFilters, currentOffset: number) => {
      if (!searchQuery.trim()) {
        setResults([]);
        setError(null);
        setSearchMode("vector");
        setHasMore(false);
        setTotalResults(0);
        return;
      }

      // Check cache
      const cacheKey = `${searchQuery}_${searchFilters.contentType || "all"}_${searchFilters.limit || 10}_${currentOffset}`;
      const cached = searchCache.get(cacheKey);
      if (cached && currentOffset === 0) {
        setResults(cached.results || []);
        setSearchMode(cached.search_mode || "vector");
        setIndexStatus(cached.index_status || null);
        setHasMore(cached.has_more || false);
        setTotalResults(cached.total_results || 0);
        setError(null);
        return;
      }

      // Cancel previous request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const requestId = ++requestIdRef.current;

      setIsLoading(true);
      setError(null);

      try {
        const response = await post<SearchAPIResponse>(
          API_ENDPOINTS.search,
          {
            query: searchQuery,
            n_results: searchFilters.limit || 10,
            offset: currentOffset,
            content_type: searchFilters.contentType || undefined,
          }
        );

        // Only update if this is the latest request
        if (requestId !== requestIdRef.current) return;

        const newResults = response.results || [];

        // Cache the response
        searchCache.set(cacheKey, response);

        if (currentOffset === 0) {
          setResults(newResults);
        } else {
          setResults((prev) => [...prev, ...newResults]);
        }

        setSearchMode(response.search_mode || "vector");
        setIndexStatus(response.index_status || null);
        setHasMore(response.has_more || false);
        setTotalResults(response.total_results || 0);
      } catch (err: any) {
        if (err.name === "AbortError") return;
        if (requestId !== requestIdRef.current) return;

        console.error("Search failed:", err);
        setError(err.message || "Search failed");
        if (currentOffset === 0) {
          setResults([]);
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  // Trigger search when debounced query changes
  useEffect(() => {
    if (debouncedQuery.trim()) {
      setOffset(0);
      performSearch(debouncedQuery, filters, 0);
    } else {
      setResults([]);
      setError(null);
    }
  }, [debouncedQuery, filters, performSearch]);

  const search = useCallback(
    (newQuery: string, newFilters?: SearchFilters) => {
      setQuery(newQuery);
      if (newFilters) {
        setFilters(newFilters);
      }
    },
    []
  );

  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  const loadMore = useCallback(() => {
    const newOffset = offset + (filters.limit || 10);
    setOffset(newOffset);
    performSearch(query, filters, newOffset);
  }, [query, filters, offset, performSearch]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    search,
    cancel,
    isLoading,
    results,
    error,
    searchMode,
    indexStatus,
    hasMore,
    totalResults,
    loadMore,
  };
}
