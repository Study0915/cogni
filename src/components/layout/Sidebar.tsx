import { ViewType, useAppStore } from "../../stores/appStore";
import { useState } from "react";
import { ShortcutsHelpPanel } from "../ui/ShortcutsHelpPanel";

interface NavItem {
  id: ViewType;
  label: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { 
    id: "knowledge", 
    label: "Knowledge", 
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    )
  },
  { 
    id: "graph", 
    label: "Graph", 
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="3" />
        <circle cx="4" cy="6" r="2" />
        <circle cx="20" cy="6" r="2" />
        <circle cx="4" cy="18" r="2" />
        <circle cx="20" cy="18" r="2" />
        <line x1="9.5" y1="10.5" x2="5.5" y2="7.5" />
        <line x1="14.5" y1="10.5" x2="18.5" y2="7.5" />
        <line x1="9.5" y1="13.5" x2="5.5" y2="16.5" />
        <line x1="14.5" y1="13.5" x2="18.5" y2="16.5" />
      </svg>
    )
  },
  { 
    id: "timeline", 
    label: "Timeline", 
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    )
  },
  { 
    id: "insights", 
    label: "Insights", 
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 2L2 7l10 5 10-5-10-5z" />
        <path d="M2 17l10 5 10-5" />
        <path d="M2 12l10 5 10-5" />
      </svg>
    )
  },
  { 
    id: "settings", 
    label: "Settings", 
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    )
  },
];

export function Sidebar() {
  const { currentView, setCurrentView, sidebarCollapsed, toggleSidebar } =
    useAppStore();
  const [showShortcuts, setShowShortcuts] = useState(false);

  return (
    <>
    <ShortcutsHelpPanel isOpen={showShortcuts} onClose={() => setShowShortcuts(false)} />
    <aside
      className={`
        flex flex-col border-r transition-all duration-300 ease-in-out
        ${sidebarCollapsed ? "w-[68px]" : "w-[240px]"}
      `}
      style={{
        background: 'var(--cogni-bg-surface)',
        borderColor: 'var(--cogni-border)',
      }}
    >
      {/* Header */}
      <div 
        className="flex items-center justify-between p-4 border-b"
        style={{ borderColor: 'var(--cogni-border)' }}
      >
        {!sidebarCollapsed && (
          <div className="flex items-center gap-2">
            <div 
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))',
              }}
            >
              <span className="text-white font-bold text-sm">C</span>
            </div>
            <h1 
              className="text-lg font-semibold"
              style={{ 
                fontFamily: 'var(--font-display)',
                color: 'var(--cogni-text-primary)',
              }}
            >
              Cogni
            </h1>
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-lg transition-colors"
          style={{ color: 'var(--cogni-text-secondary)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--cogni-bg-hover)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
          }}
        >
          <svg 
            width="16" 
            height="16" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2"
            style={{
              transform: sidebarCollapsed ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.3s ease',
            }}
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`
                w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200
              `}
              style={{
                background: isActive 
                  ? 'linear-gradient(135deg, rgba(0, 212, 255, 0.15), rgba(168, 85, 247, 0.15))'
                  : 'transparent',
                color: isActive ? 'var(--cogni-synapse-cyan)' : 'var(--cogni-text-secondary)',
                borderLeft: isActive ? '2px solid var(--cogni-synapse-cyan)' : '2px solid transparent',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'var(--cogni-bg-hover)';
                  e.currentTarget.style.color = 'var(--cogni-text-primary)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'var(--cogni-text-secondary)';
                }
              }}
            >
              <span className="flex-shrink-0">{item.icon}</span>
              {!sidebarCollapsed && (
                <span 
                  className="text-sm font-medium"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Search Button */}
      <div className="px-3 mb-3">
        <button
          onClick={() => {
            // Trigger search modal via keyboard event
            window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
          }}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all"
          style={{
            background: 'var(--cogni-bg-elevated)',
            color: 'var(--cogni-text-muted)',
            border: '1px solid var(--cogni-border)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'var(--cogni-synapse-cyan)';
            e.currentTarget.style.color = 'var(--cogni-text-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--cogni-border)';
            e.currentTarget.style.color = 'var(--cogni-text-muted)';
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          {!sidebarCollapsed && (
            <>
              <span className="flex-1 text-left text-sm" style={{ fontFamily: 'var(--font-display)' }}>
                Search
              </span>
              <kbd className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--cogni-bg-hover)', fontFamily: 'var(--font-mono)' }}>
                ⌘K
              </kbd>
            </>
          )}
        </button>
      </div>

      {/* Footer */}
      <div 
        className="p-3 border-t space-y-2"
        style={{ borderColor: 'var(--cogni-border)' }}
      >
        {/* Help button */}
        <button
          onClick={() => setShowShortcuts(true)}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all"
          style={{
            background: 'var(--cogni-bg-elevated)',
            color: 'var(--cogni-text-muted)',
            border: '1px solid var(--cogni-border)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'var(--cogni-synapse-purple)';
            e.currentTarget.style.color = 'var(--cogni-text-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--cogni-border)';
            e.currentTarget.style.color = 'var(--cogni-text-muted)';
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          {!sidebarCollapsed && (
            <>
              <span className="flex-1 text-left text-sm" style={{ fontFamily: 'var(--font-display)' }}>
                Shortcuts
              </span>
              <kbd className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--cogni-bg-hover)', fontFamily: 'var(--font-mono)' }}>
                ?
              </kbd>
            </>
          )}
        </button>

        {!sidebarCollapsed && (
          <div 
            className="text-xs text-center"
            style={{ 
              color: 'var(--cogni-text-muted)',
              fontFamily: 'var(--font-mono)',
            }}
          >
            v0.1.0
          </div>
        )}
      </div>
    </aside>
    </>
  );
}
