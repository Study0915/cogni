import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchManager, SearchResult } from "../../hooks/useSearchManager";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (item: SearchResult) => void;
}

interface SearchHistoryItem {
  query: string;
  timestamp: number;
}

const SEARCH_HISTORY_KEY = "cogni-search-history";
const MAX_HISTORY = 10;

/**
 * Highlight matching keywords in text by wrapping them in <mark> tags.
 */
function highlightText(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;

  const words = query
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 1);
  if (words.length === 0) return text;

  const escaped = words.map((w) =>
    w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);

  return parts.map((part, i) =>
    regex.test(part) ? (
      <mark
        key={i}
        style={{
          background: "rgba(0, 212, 255, 0.25)",
          color: "var(--cogni-text-primary)",
          borderRadius: "2px",
          padding: "0 1px",
        }}
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export function SearchModal({ isOpen, onClose, onSelect }: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [filterType, setFilterType] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    search,
    results,
    isLoading,
    error,
    searchMode,
    indexStatus,
    hasMore,
    totalResults,
    loadMore,
  } = useSearchManager();

  // Load search history
  useEffect(() => {
    const saved = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch {
        setHistory([]);
      }
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSelectedIndex(0);
      setShowHistory(true);
      setFilterType(null);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === "Enter" && results.length > 0) {
        handleSelect(results[selectedIndex]);
      }
    };

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }
  }, [isOpen, results, selectedIndex, onClose]);

  const saveToHistory = (searchQuery: string) => {
    const newHistory: SearchHistoryItem[] = [
      { query: searchQuery, timestamp: Date.now() },
      ...history.filter((h) => h.query !== searchQuery),
    ].slice(0, MAX_HISTORY);
    setHistory(newHistory);
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(newHistory));
  };

  const handleSearch = useCallback(
    (searchQuery: string) => {
      setQuery(searchQuery);
      setShowHistory(false);
      if (!searchQuery.trim()) {
        setShowHistory(true);
        return;
      }
      saveToHistory(searchQuery);
      search(searchQuery, {
        contentType: filterType || undefined,
        limit: 10,
      });
    },
    [filterType, search, history]
  );

  const handleSelect = (item: SearchResult) => {
    onSelect(item);
    onClose();
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem(SEARCH_HISTORY_KEY);
  };

  const getFileIcon = (type?: string) => {
    const icons: Record<string, string> = {
      pdf: "\u{1F4C4}",
      markdown: "\u{1F4DD}",
      code: "\u{1F40D}",
      image: "\u{1F5BC}\u{FE0F}",
      audio: "\u{1F3B5}",
      video: "\u{1F3AC}",
    };
    return icons[type || ""] || "\u{1F4CE}";
  };

  const getScoreColor = (confidence?: string) => {
    switch (confidence) {
      case "high":
        return "var(--cogni-synapse-cyan)";
      case "medium":
        return "#f59e0b";
      case "low":
        return "#ef4444";
      default:
        return "var(--cogni-text-muted)";
    }
  };

  const filteredResults = filterType
    ? results.filter((r) => r.metadata?.content_type === filterType)
    : results;

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0"
        style={{
          background: "rgba(0, 0, 0, 0.5)",
          backdropFilter: "blur(4px)",
        }}
      />

      {/* Modal */}
      <div
        className="relative w-full max-w-2xl rounded-2xl overflow-hidden animate-fadeIn"
        style={{
          background: "var(--cogni-bg-surface)",
          border: "1px solid var(--cogni-border)",
          boxShadow: "0 0 40px rgba(0, 212, 255, 0.2)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div
          className="flex items-center gap-3 p-4"
          style={{ borderBottom: "1px solid var(--cogni-border)" }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--cogni-text-muted)"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.trim()) {
                handleSearch(e.target.value);
              } else {
                setShowHistory(true);
              }
            }}
            onFocus={() => setShowHistory(true)}
            placeholder="Search your knowledge base..."
            className="flex-1 bg-transparent outline-none"
            style={{
              color: "var(--cogni-text-primary)",
              fontFamily: "var(--font-display)",
              fontSize: "16px",
            }}
          />
          {isLoading && <div className="spinner" />}
          <kbd
            className="px-2 py-1 rounded text-xs"
            style={{
              background: "var(--cogni-bg-elevated)",
              color: "var(--cogni-text-muted)",
              fontFamily: "var(--font-mono)",
            }}
          >
            ESC
          </kbd>
        </div>

        {/* Filters */}
        <div
          className="flex gap-2 px-4 py-2"
          style={{ borderBottom: "1px solid var(--cogni-border)" }}
        >
          {[
            { id: null, label: "All" },
            { id: "pdf", label: "\u{1F4C4} PDF" },
            { id: "markdown", label: "\u{1F4DD} Notes" },
            { id: "code", label: "\u{1F40D} Code" },
            { id: "image", label: "\u{1F5BC}\u{FE0F} Images" },
            { id: "audio", label: "\u{1F3B5} Audio" },
          ].map((filter) => (
            <button
              key={filter.id || "all"}
              onClick={() => {
                setFilterType(filter.id);
                if (query.trim()) {
                  search(query, {
                    contentType: filter.id || undefined,
                    limit: 10,
                  });
                }
              }}
              className="px-3 py-1 rounded-lg text-xs transition-all"
              style={{
                background:
                  filterType === filter.id
                    ? "var(--cogni-synapse-cyan)"
                    : "var(--cogni-bg-elevated)",
                color:
                  filterType === filter.id
                    ? "white"
                    : "var(--cogni-text-secondary)",
                fontFamily: "var(--font-display)",
              }}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Search mode warning banner */}
        {searchMode && searchMode !== "vector" && (
          <div
            className="px-4 py-2 text-xs flex items-center gap-2"
            style={{
              background: "rgba(245, 158, 11, 0.15)",
              color: "#f59e0b",
              borderBottom: "1px solid var(--cogni-border)",
              fontFamily: "var(--font-display)",
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>
              {searchMode === "text_fallback"
                ? "Using text search (vector index unavailable)"
                : searchMode === "degraded"
                  ? "Search running in degraded mode"
                  : `Search mode: ${searchMode}`}
            </span>
          </div>
        )}

        {/* Index loading status banner */}
        {indexStatus && !indexStatus.loaded && (
          <div
            className="px-4 py-2 text-xs flex items-center gap-2"
            style={{
              background: "rgba(59, 130, 246, 0.15)",
              color: "#3b82f6",
              borderBottom: "1px solid var(--cogni-border)",
              fontFamily: "var(--font-display)",
            }}
          >
            <div className="spinner" style={{ width: 12, height: 12 }} />
            <span>
              Loading index: {indexStatus.loaded_chunks}/{indexStatus.total_chunks}{" "}
              chunks
            </span>
          </div>
        )}

        {/* Error banner */}
        {error && (
          <div
            className="px-4 py-2 text-xs flex items-center gap-2"
            style={{
              background: "rgba(239, 68, 68, 0.15)",
              color: "#ef4444",
              borderBottom: "1px solid var(--cogni-border)",
              fontFamily: "var(--font-display)",
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* Results or History */}
        <div className="max-h-[400px] overflow-auto p-2">
          {/* Search History */}
          {showHistory && history.length > 0 && !query.trim() && (
            <div>
              <div className="flex items-center justify-between px-3 py-2">
                <span
                  className="text-xs font-medium"
                  style={{
                    color: "var(--cogni-text-muted)",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  Recent Searches
                </span>
                <button
                  onClick={clearHistory}
                  className="text-xs px-2 py-1 rounded hover:bg-gray-700"
                  style={{
                    color: "var(--cogni-text-muted)",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  Clear
                </button>
              </div>
              {history.map((item, index) => (
                <button
                  key={index}
                  className="w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center gap-3"
                  style={{ color: "var(--cogni-text-secondary)" }}
                  onClick={() => handleSearch(item.query)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background =
                      "var(--cogni-bg-hover)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  <span
                    className="text-sm"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {item.query}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Search Results */}
          {!showHistory && filteredResults.length > 0 && (
            <div>
              {filteredResults.map((result, index) => (
                <button
                  key={result.id}
                  className={`w-full text-left p-3 rounded-xl transition-colors ${
                    index === selectedIndex
                      ? "ring-1 ring-[var(--cogni-synapse-cyan)]"
                      : ""
                  }`}
                  style={{
                    background:
                      index === selectedIndex
                        ? "var(--cogni-bg-hover)"
                        : "transparent",
                  }}
                  onClick={() => handleSelect(result)}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: "var(--cogni-bg-elevated)" }}
                    >
                      <span className="text-lg">
                        {getFileIcon(result.metadata?.content_type)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className="font-medium truncate"
                        style={{
                          color: "var(--cogni-text-primary)",
                          fontFamily: "var(--font-display)",
                        }}
                      >
                        {result.metadata?.title || "Untitled"}
                      </p>
                      <p
                        className="text-sm truncate mt-1"
                        style={{ color: "var(--cogni-text-muted)" }}
                      >
                        {highlightText(
                          result.text.substring(0, 150),
                          query
                        )}
                      </p>
                      {/* Related entities */}
                      {result.related_entities &&
                        result.related_entities.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {result.related_entities.map((entity) => (
                              <span
                                key={entity.id}
                                className="px-1.5 py-0.5 rounded text-[10px]"
                                style={{
                                  background:
                                    "rgba(0, 212, 255, 0.08)",
                                  color:
                                    "var(--cogni-text-secondary)",
                                  fontFamily: "var(--font-mono)",
                                  border:
                                    "1px solid rgba(0, 212, 255, 0.15)",
                                }}
                              >
                                {entity.entity}
                              </span>
                            ))}
                          </div>
                        )}
                    </div>
                    <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
                      <span
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{
                          background: "rgba(0, 212, 255, 0.1)",
                          color: getScoreColor(result.confidence),
                          fontFamily: "var(--font-mono)",
                        }}
                      >
                        {result.score.toFixed(0)}
                      </span>
                      {result.score_source && (
                        <span
                          className="text-[10px]"
                          style={{
                            color: "var(--cogni-text-muted)",
                            fontFamily: "var(--font-mono)",
                          }}
                        >
                          {result.score_source}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}

              {/* Load more button */}
              {hasMore && (
                <button
                  onClick={loadMore}
                  className="w-full py-2 mt-1 rounded-lg text-xs transition-colors"
                  style={{
                    background: "var(--cogni-bg-elevated)",
                    color: "var(--cogni-text-secondary)",
                    fontFamily: "var(--font-display)",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background =
                      "var(--cogni-bg-hover)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background =
                      "var(--cogni-bg-elevated)";
                  }}
                >
                  Load more ({totalResults} total)
                </button>
              )}
            </div>
          )}

          {/* Empty states */}
          {!showHistory && query.trim() && filteredResults.length === 0 && !isLoading && (
            <div className="p-8 text-center">
              <p
                className="text-lg mb-2"
                style={{
                  color: "var(--cogni-text-muted)",
                  fontFamily: "var(--font-display)",
                }}
              >
                No results found for &ldquo;{query}&rdquo;
              </p>
              <p
                className="text-sm mb-4"
                style={{ color: "var(--cogni-text-muted)" }}
              >
                Try different keywords or adjust your filters
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {["Summarize notes", "Find PDFs", "Recent code"].map(
                  (suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => handleSearch(suggestion)}
                      className="px-3 py-1.5 rounded-lg text-xs transition-colors"
                      style={{
                        background: "var(--cogni-bg-elevated)",
                        color: "var(--cogni-text-secondary)",
                        fontFamily: "var(--font-display)",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background =
                          "var(--cogni-bg-hover)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background =
                          "var(--cogni-bg-elevated)";
                      }}
                    >
                      {suggestion}
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {!showHistory && !query.trim() && (
            <div className="p-8 text-center">
              <p style={{ color: "var(--cogni-text-muted)" }}>
                Start typing to search...
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between p-3"
          style={{ borderTop: "1px solid var(--cogni-border)" }}
        >
          <div className="flex items-center gap-4">
            <span
              className="text-xs"
              style={{
                color: "var(--cogni-text-muted)",
                fontFamily: "var(--font-mono)",
              }}
            >
              ↑↓ Navigate
            </span>
            <span
              className="text-xs"
              style={{
                color: "var(--cogni-text-muted)",
                fontFamily: "var(--font-mono)",
              }}
            >
              ↵ Select
            </span>
            <span
              className="text-xs"
              style={{
                color: "var(--cogni-text-muted)",
                fontFamily: "var(--font-mono)",
              }}
            >
              esc Close
            </span>
          </div>
          <span
            className="text-xs"
            style={{
              color: "var(--cogni-text-muted)",
              fontFamily: "var(--font-mono)",
            }}
          >
            {filteredResults.length}
            {totalResults > filteredResults.length
              ? `/${totalResults}`
              : ""}{" "}
            results
          </span>
        </div>
      </div>
    </div>
  );
}
