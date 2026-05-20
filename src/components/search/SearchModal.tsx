import { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";

interface SearchResult {
  id: string;
  text: string;
  metadata: {
    source?: string;
    title?: string;
    [key: string]: any;
  };
  score: number;
}

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (item: SearchResult) => void;
}

export function SearchModal({ isOpen, onClose, onSelect }: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setResults([]);
      setSelectedIndex(0);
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
        onSelect(results[selectedIndex]);
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }
  }, [isOpen, results, selectedIndex, onClose, onSelect]);

  const handleSearch = async (searchQuery: string) => {
    setQuery(searchQuery);
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("http://127.0.0.1:8000/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: searchQuery,
          use_rag: true,
          n_results: 5,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setResults(data.sources || []);
      }
    } catch (error) {
      console.error("Search failed:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]"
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
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search your knowledge base..."
            className="flex-1 bg-transparent outline-none"
            style={{
              color: "var(--cogni-text-primary)",
              fontFamily: "var(--font-display)",
              fontSize: "16px",
            }}
          />
          {loading && <div className="spinner" />}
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

        {/* Results */}
        <div className="max-h-[400px] overflow-auto p-2">
          {results.length === 0 && query.trim() && !loading && (
            <div className="p-8 text-center">
              <p style={{ color: "var(--cogni-text-muted)" }}>
                No results found for "{query}"
              </p>
            </div>
          )}

          {results.length === 0 && !query.trim() && (
            <div className="p-8 text-center">
              <p style={{ color: "var(--cogni-text-muted)" }}>
                Start typing to search...
              </p>
            </div>
          )}

          {results.map((result, index) => (
            <button
              key={result.id}
              className={`w-full text-left p-3 rounded-xl transition-colors ${
                index === selectedIndex ? "ring-1" : ""
              }`}
              style={{
                background:
                  index === selectedIndex
                    ? "var(--cogni-bg-hover)"
                    : "transparent",
                ringColor: "var(--cogni-synapse-cyan)",
              }}
              onClick={() => {
                onSelect(result);
                onClose();
              }}
              onMouseEnter={() => setSelectedIndex(index)}
            >
              <div className="flex items-start gap-3">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{
                    background:
                      index === selectedIndex
                        ? "linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(168, 85, 247, 0.2))"
                        : "var(--cogni-bg-elevated)",
                  }}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={
                      index === selectedIndex
                        ? "var(--cogni-synapse-cyan)"
                        : "var(--cogni-text-muted)"
                    }
                    strokeWidth="2"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p
                    className="font-medium truncate"
                    style={{
                      color:
                        index === selectedIndex
                          ? "var(--cogni-text-primary)"
                          : "var(--cogni-text-secondary)",
                      fontFamily: "var(--font-display)",
                    }}
                  >
                    {result.metadata.title || "Untitled"}
                  </p>
                  <p
                    className="text-sm truncate mt-1"
                    style={{ color: "var(--cogni-text-muted)" }}
                  >
                    {result.text.substring(0, 100)}...
                  </p>
                </div>
                <span
                  className="text-xs px-2 py-0.5 rounded-full flex-shrink-0"
                  style={{
                    background: "rgba(0, 212, 255, 0.1)",
                    color: "var(--cogni-synapse-cyan)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {(result.score * 100).toFixed(0)}%
                </span>
              </div>
            </button>
          ))}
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
            {results.length} results
          </span>
        </div>
      </div>
    </div>
  );
}
