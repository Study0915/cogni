import { useState, useEffect, useCallback } from "react";

interface ShortcutGroup {
  title: string;
  shortcuts: Array<{
    keys: string;
    label: string;
  }>;
}

const shortcutGroups: ShortcutGroup[] = [
  {
    title: "Navigation",
    shortcuts: [
      { keys: "Ctrl+K", label: "Open search" },
      { keys: "Ctrl+/", label: "Toggle chat panel" },
      { keys: "Ctrl+N", label: "New knowledge item" },
      { keys: "?", label: "Toggle this help panel" },
      { keys: "Esc", label: "Close modal / deselect" },
    ],
  },
  {
    title: "Search",
    shortcuts: [
      { keys: "↑ ↓", label: "Navigate results" },
      { keys: "Enter", label: "Select result" },
      { keys: "Esc", label: "Close search" },
    ],
  },
  {
    title: "Chat",
    shortcuts: [
      { keys: "Enter", label: "Send message" },
      { keys: "Ctrl+/", label: "Toggle chat panel" },
    ],
  },
];

interface ShortcutsHelpPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ShortcutsHelpPanel({ isOpen, onClose }: ShortcutsHelpPanelProps) {
  const [isExiting, setIsExiting] = useState(false);

  const handleClose = useCallback(() => {
    setIsExiting(true);
    setTimeout(() => {
      setIsExiting(false);
      onClose();
    }, 200);
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "?") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, handleClose]);

  if (!isOpen && !isExiting) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      onClick={handleClose}
      style={{
        opacity: isExiting ? 0 : 1,
        transition: "opacity 0.2s ease",
      }}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 animate-backdropIn"
        style={{
          background: "rgba(0, 0, 0, 0.6)",
          backdropFilter: "blur(4px)",
        }}
      />

      {/* Panel */}
      <div
        className="relative w-full max-w-lg rounded-2xl overflow-hidden animate-scaleIn"
        style={{
          background: "var(--cogni-bg-surface)",
          border: "1px solid var(--cogni-border)",
          boxShadow: "0 0 60px rgba(0, 212, 255, 0.15)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between p-5"
          style={{ borderBottom: "1px solid var(--cogni-border)" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                background: "linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(168, 85, 247, 0.2))",
              }}
            >
              <svg
                width="18"
                height="18"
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
            </div>
            <div>
              <h2
                className="text-lg font-semibold"
                style={{
                  color: "var(--cogni-text-primary)",
                  fontFamily: "var(--font-display)",
                }}
              >
                Keyboard Shortcuts
              </h2>
              <p
                className="text-xs"
                style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}
              >
                Press ? to toggle this panel
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg transition-colors"
            style={{ color: "var(--cogni-text-secondary)" }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--cogni-bg-hover)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-6">
          {shortcutGroups.map((group) => (
            <div key={group.title}>
              <h3
                className="text-xs font-semibold uppercase tracking-wider mb-3"
                style={{
                  color: "var(--cogni-synapse-cyan)",
                  fontFamily: "var(--font-display)",
                }}
              >
                {group.title}
              </h3>
              <div className="space-y-2">
                {group.shortcuts.map((shortcut) => (
                  <div
                    key={shortcut.keys + shortcut.label}
                    className="flex items-center justify-between px-3 py-2 rounded-xl"
                    style={{
                      background: "var(--cogni-bg-elevated)",
                    }}
                  >
                    <span
                      className="text-sm"
                      style={{
                        color: "var(--cogni-text-primary)",
                        fontFamily: "var(--font-display)",
                      }}
                    >
                      {shortcut.label}
                    </span>
                    <kbd
                      className="text-xs px-2.5 py-1 rounded-lg"
                      style={{
                        background: "var(--cogni-bg-surface)",
                        color: "var(--cogni-synapse-cyan)",
                        fontFamily: "var(--font-mono)",
                        border: "1px solid var(--cogni-border)",
                      }}
                    >
                      {shortcut.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-center p-4"
          style={{ borderTop: "1px solid var(--cogni-border)" }}
        >
          <span
            className="text-xs"
            style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}
          >
            Press <kbd className="px-1.5 py-0.5 rounded mx-1" style={{ background: "var(--cogni-bg-elevated)", color: "var(--cogni-synapse-cyan)" }}>?</kbd> or <kbd className="px-1.5 py-0.5 rounded mx-1" style={{ background: "var(--cogni-bg-elevated)", color: "var(--cogni-synapse-cyan)" }}>Esc</kbd> to close
          </span>
        </div>
      </div>
    </div>
  );
}
