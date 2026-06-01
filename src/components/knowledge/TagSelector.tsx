import { useState, useEffect, useRef } from "react";

interface Tag {
  id: string;
  name: string;
  color: string;
  count: number;
}

interface TagSelectorProps {
  selectedTags: string[];
  onChange: (tags: string[]) => void;
  availableTags?: Tag[];
  placeholder?: string;
  allowCreate?: boolean;
}

export function TagSelector({
  selectedTags,
  onChange,
  availableTags = [],
  placeholder = "Select tags...",
  allowCreate = true,
}: TagSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredTags = availableTags.filter(
    (tag) =>
      tag.name.toLowerCase().includes(searchText.toLowerCase()) &&
      !selectedTags.includes(tag.name)
  );

  const handleToggleTag = (tagName: string) => {
    if (selectedTags.includes(tagName)) {
      onChange(selectedTags.filter((t) => t !== tagName));
    } else {
      onChange([...selectedTags, tagName]);
    }
  };

  const handleCreateTag = () => {
    const trimmed = searchText.trim();
    if (trimmed && !selectedTags.includes(trimmed) && allowCreate) {
      onChange([...selectedTags, trimmed]);
      setSearchText("");
    }
  };

  const getTagColor = (tagName: string) => {
    const existing = availableTags.find((t) => t.name === tagName);
    if (existing) return existing.color;
    const colors = ["#00d4ff", "#a855f7", "#ec4899", "#10b981", "#f59e0b", "#ef4444", "#3b82f6", "#8b5cf6"];
    const hash = tagName.split("").reduce((sum, c) => sum + c.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  return (
    <div ref={containerRef} className="relative">
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 p-2 rounded-xl cursor-pointer min-h-[40px] flex-wrap transition-all"
        style={{
          background: "var(--cogni-bg-elevated)",
          border: `1px solid ${isOpen ? "var(--cogni-synapse-cyan)" : "var(--cogni-border)"}`,
        }}
      >
        {selectedTags.length === 0 ? (
          <span
            className="text-sm px-1"
            style={{
              color: "var(--cogni-text-muted)",
              fontFamily: "var(--font-display)",
            }}
          >
            {placeholder}
          </span>
        ) : (
          selectedTags.map((tag) => {
            const color = getTagColor(tag);
            return (
              <span
                key={tag}
                className="flex items-center gap-1 px-2 py-0.5 rounded-md text-xs"
                style={{
                  background: `${color}20`,
                  color: color,
                  fontFamily: "var(--font-mono)",
                }}
              >
                {tag}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleTag(tag);
                  }}
                  className="ml-0.5 hover:opacity-70"
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </span>
            );
          })
        )}
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--cogni-text-muted)"
          strokeWidth="2"
          className="ml-auto flex-shrink-0"
          style={{
            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.2s ease",
          }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </div>

      {isOpen && (
        <div
          className="absolute z-20 w-full mt-1 rounded-xl overflow-hidden animate-scaleIn"
          style={{
            background: "var(--cogni-bg-surface)",
            border: "1px solid var(--cogni-border)",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4)",
            maxHeight: "240px",
          }}
        >
          <div className="p-2">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleCreateTag();
                }
              }}
              placeholder="Search or create..."
              className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none"
              style={{
                background: "var(--cogni-bg-elevated)",
                color: "var(--cogni-text-primary)",
                fontFamily: "var(--font-display)",
              }}
              autoFocus
            />
          </div>

          <div className="overflow-auto" style={{ maxHeight: "180px" }}>
            {searchText && allowCreate && (
              <button
                onClick={handleCreateTag}
                className="w-full px-3 py-2 text-left text-sm flex items-center gap-2 transition-colors"
                style={{ color: "var(--cogni-synapse-cyan)" }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "var(--cogni-bg-hover)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span style={{ fontFamily: "var(--font-display)" }}>Create "{searchText}"</span>
              </button>
            )}

            {filteredTags.map((tag) => (
              <button
                key={tag.id}
                onClick={() => handleToggleTag(tag.name)}
                className="w-full px-3 py-2 text-left text-sm flex items-center justify-between transition-colors"
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "var(--cogni-bg-hover)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ background: tag.color }}
                  />
                  <span
                    style={{
                      color: "var(--cogni-text-primary)",
                      fontFamily: "var(--font-display)",
                    }}
                  >
                    {tag.name}
                  </span>
                </div>
                <span
                  className="text-xs"
                  style={{
                    color: "var(--cogni-text-muted)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {tag.count}
                </span>
              </button>
            ))}

            {filteredTags.length === 0 && !searchText && (
              <div className="px-3 py-4 text-center text-xs" style={{ color: "var(--cogni-text-muted)" }}>
                No tags available
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
