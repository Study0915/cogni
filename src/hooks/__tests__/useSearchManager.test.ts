import { renderHook, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useSearchManager } from "../useSearchManager";

// Mock the API client
vi.mock("../../utils/apiClient", () => ({
  post: vi.fn(),
}));

// Mock the cache
vi.mock("../../utils/cache", () => ({
  searchCache: {
    get: vi.fn(() => null),
    set: vi.fn(),
  },
}));

// Mock useDebounce to pass through immediately (we test integration, not debounce itself)
vi.mock("../useDebounce", () => ({
  useDebounce: vi.fn((value: string) => value),
}));

import { post } from "../../utils/apiClient";
import { searchCache } from "../../utils/cache";
import { useDebounce } from "../useDebounce";

describe("useSearchManager", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    // Re-setup default implementations after reset
    vi.mocked(searchCache.get).mockReturnValue(undefined);
    vi.mocked(useDebounce).mockImplementation((value: string) => value);
  });

  it("should not search on empty query", async () => {
    const { result } = renderHook(() => useSearchManager());

    await act(async () => {
      result.current.search("");
    });

    expect(post).not.toHaveBeenCalled();
    expect(result.current.results).toEqual([]);
  });

  it("should call API with correct parameters on search", async () => {
    const mockResponse = {
      results: [{ id: "1", text: "test", metadata: {}, score: 80 }],
      search_mode: "vector",
      index_status: { loaded: true, total_chunks: 100, loaded_chunks: 100 },
    };
    vi.mocked(post).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useSearchManager());

    await act(async () => {
      result.current.search("machine learning");
    });

    expect(post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        query: "machine learning",
      })
    );

    expect(result.current.results).toHaveLength(1);
    expect(result.current.results[0].text).toBe("test");
  });

  it("should return cached results on cache hit", async () => {
    const cachedResults = [
      { id: "1", text: "cached", metadata: {}, score: 90, score_source: "chromadb", confidence: "high" },
    ];
    vi.mocked(searchCache.get).mockReturnValue({
      results: cachedResults,
      search_mode: "vector",
      index_status: { loaded: true, total_chunks: 100, loaded_chunks: 100 },
    });

    const { result } = renderHook(() => useSearchManager());

    await act(async () => {
      result.current.search("cached query");
    });

    // Should not call API if cache hit
    expect(post).not.toHaveBeenCalled();
    expect(result.current.results).toEqual(cachedResults);
  });

  it("should set error on API failure", async () => {
    vi.mocked(post).mockRejectedValue(new Error("Network error"));

    const { result } = renderHook(() => useSearchManager());

    await act(async () => {
      result.current.search("failing query");
    });

    await waitFor(() => {
      expect(result.current.error).toBeTruthy();
    });
  });

  it("should handle multiple searches and only use latest results", async () => {
    let callCount = 0;
    vi.mocked(post).mockImplementation(async () => {
      callCount++;
      if (callCount === 1) {
        // First call - return results for "first"
        return {
          results: [{ id: "1", text: "first result", metadata: {}, score: 80 }],
          search_mode: "vector",
          index_status: { loaded: true, total_chunks: 100, loaded_chunks: 100 },
          has_more: false,
          total_results: 1,
        };
      }
      // Second call - return results for "second"
      return {
        results: [{ id: "2", text: "second result", metadata: {}, score: 90 }],
        search_mode: "vector",
        index_status: { loaded: true, total_chunks: 100, loaded_chunks: 100 },
        has_more: false,
        total_results: 1,
      };
    });

    const { result } = renderHook(() => useSearchManager());

    // First search
    await act(async () => {
      result.current.search("first");
    });

    // Second search immediately (should cancel first via requestId)
    await act(async () => {
      result.current.search("second");
    });

    // The results should be from the second search (or latest)
    await waitFor(() => {
      expect(result.current.results).toHaveLength(1);
      expect(result.current.results[0].text).toBe("second result");
    });
  });

  it("should expose searchMode from response", async () => {
    vi.mocked(post).mockResolvedValue({
      results: [],
      search_mode: "text_fallback",
      index_status: { loaded: true, total_chunks: 0, loaded_chunks: 0 },
      has_more: false,
      total_results: 0,
    });

    const { result } = renderHook(() => useSearchManager());

    await act(async () => {
      result.current.search("degraded");
    });

    await waitFor(() => {
      expect(result.current.searchMode).toBe("text_fallback");
    });
  });
});
