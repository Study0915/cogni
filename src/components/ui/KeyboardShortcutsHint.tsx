import { useState, useEffect } from "react";

interface Shortcut {
  keys: string;
  label: string;
  description: string;
}

const shortcuts: Shortcut[] = [
  { keys: "Ctrl+K", label: "Search", description: "Search your knowledge base" },
  { keys: "Ctrl+/", label: "Chat", description: "Toggle AI assistant chat" },
  { keys: "Ctrl+N", label: "New", description: "Create a new knowledge item" },
  { keys: "?", label: "Help", description: "Show all keyboard shortcuts" },
  { keys: "Esc", label: "Close", description: "Close modals and panels" },
];

const HINT_DISMISS_KEY = "cogni-shortcuts-hint-dismissed";

export function KeyboardShortcutsHint() {
  const [visible, setVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem(HINT_DISMISS_KEY);
    if (!dismissed) {
      const timer = setTimeout(() => setVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const dismiss = () => {
    setIsExiting(true);
    setTimeout(() => {
      setVisible(false);
      localStorage.setItem(HINT_DISMISS_KEY, "true");
    }, 300);
  };

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40"
      style={{
        opacity: isExiting ? 0 : 1,
        transform: isExiting
          ? "translateX(-50%) translateY(20px)"
          : "translateX(-50%) translateY(0)",
        transition: "all 0.3s ease",
      }}
    >
      <div
        className="flex items-center gap-3 px-5 py-3 rounded-2xl"
        style={{
          background: "var(--cogni-bg-surface)",
          border: "1px solid var(--cogni-border)",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4), 0 0 20px rgba(0, 212, 255, 0.1)",
        }}
      >
        <div className="flex items-center gap-2">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--cogni-synapse-cyan)"
            strokeWidth="2"
          >
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01" />
            <path d="M8 12h8" />
            <path d="M6 16h.01M10 16h.01M14 16h.01M18 16h.01" />
          </svg>
          <span
            className="text-sm font-medium"
            style={{
              color: "var(--cogni-text-primary)",
              fontFamily: "var(--font-display)",
            }}
          >
            Keyboard Shortcuts
          </span>
        </div>

        <div className="w-px h-6" style={{ background: "var(--cogni-border)" }} />

        <div className="flex items-center gap-2">
          {shortcuts.slice(0, 3).map((s) => (
            <kbd
              key={s.keys}
              className="text-xs px-2 py-1 rounded-lg flex items-center gap-1.5"
              style={{
                background: "var(--cogni-bg-elevated)",
                color: "var(--cogni-text-secondary)",
                fontFamily: "var(--font-mono)",
                border: "1px solid var(--cogni-border)",
              }}
            >
              <span className="text-[10px]" style={{ color: "var(--cogni-synapse-cyan)" }}>
                {s.keys}
              </span>
              <span>{s.label}</span>
            </kbd>
          ))}
        </div>

        <button
          onClick={dismiss}
          className="p-1.5 rounded-lg transition-all hover:scale-105"
          style={{ color: "var(--cogni-text-muted)" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--cogni-bg-hover)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
