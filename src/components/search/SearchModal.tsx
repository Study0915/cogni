import { useState, useEffect, useRef, useCallback } from "react";
import { API_ENDPOINTS } from "../../config/api";
import { post, ApiError } from "../../utils/apiClient";
import { useToast } from "../ui/Toast";

interface SearchResult {
  id: string;
  text: string;
  metadata: {
    source?: string;
    title?: string;
    content_type?: string;
    [key: string]: any;
  };
  score: number;
}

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

export function SearchModal({ isOpen, onClose, onSelect }: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [filterType, setFilterType] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { addToast } = useToast();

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
      setResults([]);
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

  const handleSearch = useCallback(async (searchQuery: string) => {
    setQuery(searchQuery);
    setShowHistory(false);
    if (!searchQuery.trim()) {
      setResults([]);
      setShowHistory(true);
      return;
    }

    setLoading(true);
    saveToHistory(searchQuery);

    try {
      const data = await post<{ sources: SearchResult[] }>(
        API_ENDPOINTS.chat,
        {
          message: searchQuery,
          use_rag: true,
          n_results: 10,
        }
      );

      let searchResults = data.sources || [];

      // Apply filter
      if (filterType) {
        searchResults = searchResults.filter(
          (r: SearchResult) => r.metadata?.content_type === filterType
        );
      }

      setResults(searchResults);
    } catch (error) {
      console.error("Search failed:", error);
      if (error instanceof ApiError) {
        addToast("error", `Search failed: ${error.message}`);
      } else {
        addToast("error", "Search failed. Please check if the backend is running.");
      }
    } finally {
      setLoading(false);
    }
  }, [filterType, history]);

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
      pdf: "📄",
      markdown: "📝",
      code: "🐍",
      image: "🖼️",
      audio: "🎵",
      video: "🎬",
    };
    return icons[type || ""] || "📎";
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
        style={{ background: "rgba(0, 0, 0, 0.5)", backdropFilter: "blur(4px)" }}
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
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--cogni-text-muted)" strokeWidth="2">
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
                setResults([]);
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
          {loading && <div className="spinner" />}
          <kbd className="px-2 py-1 rounded text-xs" style={{ background: "var(--cogni-bg-elevated)", color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}>
            ESC
          </kbd>
        </div>

        {/* Filters */}
        <div className="flex gap-2 px-4 py-2" style={{ borderBottom: "1px solid var(--cogni-border)" }}>
          {[
            { id: null, label: "All" },
            { id: "pdf", label: "📄 PDF" },
            { id: "markdown", label: "📝 Notes" },
            { id: "code", label: "🐍 Code" },
            { id: "image", label: "🖼️ Images" },
            { id: "audio", label: "🎵 Audio" },
          ].map((filter) => (
            <button
              key={filter.id || "all"}
              onClick={() => {
                setFilterType(filter.id);
                if (query.trim()) {
                  handleSearch(query);
                }
              }}
              className="px-3 py-1 rounded-lg text-xs transition-all"
              style={{
                background: filterType === filter.id ? "var(--cogni-synapse-cyan)" : "var(--cogni-bg-elevated)",
                color: filterType === filter.id ? "white" : "var(--cogni-text-secondary)",
                fontFamily: "var(--font-display)",
              }}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Results or History */}
        <div className="max-h-[400px] overflow-auto p-2">
          {/* Search History */}
          {showHistory && history.length > 0 && !query.trim() && (
            <div>
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-xs font-medium" style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-display)" }}>
                  Recent Searches
                </span>
                <button
                  onClick={clearHistory}
                  className="text-xs px-2 py-1 rounded hover:bg-gray-700"
                  style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-display)" }}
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
                    e.currentTarget.style.background = "var(--cogni-bg-hover)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  <span className="text-sm" style={{ fontFamily: "var(--font-display)" }}>{item.query}</span>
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
                    index === selectedIndex ? "ring-1 ring-[var(--cogni-synapse-cyan)]" : ""
                  }`}
                  style={{
                    background: index === selectedIndex ? "var(--cogni-bg-hover)" : "transparent",
                  }}
                  onClick={() => handleSelect(result)}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "var(--cogni-bg-elevated)" }}>
                      <span className="text-lg">{getFileIcon(result.metadata?.content_type)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate" style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}>
                        {result.metadata?.title || "Untitled"}
                      </p>
                      <p className="text-sm truncate mt-1" style={{ color: "var(--cogni-text-muted)" }}>
                        {result.text.substring(0, 100)}...
                      </p>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded-full flex-shrink-0" style={{ background: "rgba(0, 212, 255, 0.1)", color: "var(--cogni-synapse-cyan)", fontFamily: "var(--font-mono)" }}>
                      {(result.score * 100).toFixed(0)}%
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Empty states */}
          {!showHistory && query.trim() && filteredResults.length === 0 && !loading && (
            <div className="p-8 text-center">
              <p style={{ color: "var(--cogni-text-muted)" }}>No results found for "{query}"</p>
            </div>
          )}

          {!showHistory && !query.trim() && (
            <div className="p-8 text-center">
              <p style={{ color: "var(--cogni-text-muted)" }}>Start typing to search...</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-3" style={{ borderTop: "1px solid var(--cogni-border)" }}>
          <div className="flex items-center gap-4">
            <span className="text-xs" style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}>↑↓ Navigate</span>
            <span className="text-xs" style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}>↵ Select</span>
            <span className="text-xs" style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}>esc Close</span>
          </div>
          <span className="text-xs" style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}>
            {filteredResults.length} results
          </span>
        </div>
      </div>
    </div>
  );
}
