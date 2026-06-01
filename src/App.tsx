import { useState, useEffect, useCallback } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import { KnowledgeView } from "./components/layout/MainContent";
import { ChatPanel } from "./components/layout/ChatPanel";
import { SearchModal } from "./components/search/SearchModal";
import { KnowledgeDetail } from "./components/knowledge/KnowledgeDetail";
import { WelcomePage } from "./components/welcome/WelcomePage";
import { GraphView } from "./components/graph/GraphView";
import { TimelineView } from "./components/timeline/TimelineView";
import { InsightsView } from "./components/insights/InsightsView";
import { SettingsView } from "./components/settings/SettingsView";
import { ToastProvider } from "./components/ui/Toast";
import { ErrorBoundary } from "./components/ui/ErrorBoundary";
import { KeyboardShortcutsHint } from "./components/ui/KeyboardShortcutsHint";
import { ShortcutsHelpPanel } from "./components/ui/ShortcutsHelpPanel";
import { AnimatedOutlet } from "./components/ui/AnimatedOutlet";
import { useAppStore } from "./stores/appStore";

function App() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);
  const [currentViewKey, setCurrentViewKey] = useState("knowledge");
  const [refreshKey, setRefreshKey] = useState(0);
  const { toggleChat, currentView } = useAppStore();

  // Check if first visit
  useEffect(() => {
    const hasVisited = localStorage.getItem("cogni-visited");
    if (!hasVisited) {
      setShowWelcome(true);
    }
  }, []);

  const handleDismissWelcome = useCallback(() => {
    setShowWelcome(false);
    localStorage.setItem("cogni-visited", "true");
  }, []);

  // Track view changes for animation
  useEffect(() => {
    setCurrentViewKey(currentView);
  }, [currentView]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + K: Open search
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      // Ctrl/Cmd + /: Toggle chat
      if ((e.ctrlKey || e.metaKey) && e.key === "/") {
        e.preventDefault();
        toggleChat();
      }
      // Ctrl/Cmd + N: New item (placeholder)
      if ((e.ctrlKey || e.metaKey) && e.key === "n") {
        e.preventDefault();
        document.getElementById("file-input")?.click();
      }
      // ?: Show shortcuts help
      if (e.key === "?" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setShowShortcutsHelp((prev) => !prev);
      }
      // Escape: Close modals
      if (e.key === "Escape") {
        if (searchOpen) {
          setSearchOpen(false);
        } else if (selectedItemId) {
          setSelectedItemId(null);
        } else if (showShortcutsHelp) {
          setShowShortcutsHelp(false);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleChat, searchOpen, selectedItemId, showShortcutsHelp]);

  const handleSearchSelect = useCallback((item: any) => {
    setSelectedItemId(item.id);
  }, []);

  const handleItemDeleted = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
    setSelectedItemId(null);
  }, []);

  return (
    <ErrorBoundary>
      <ToastProvider>
        <div
          className="flex h-screen"
          style={{
            background: "var(--cogni-bg-deep)",
            color: "var(--cogni-text-primary)",
          }}
        >
          <Sidebar />
          <AnimatedOutlet transitionKey={currentViewKey} className="flex-1 overflow-auto">
            {currentView === "knowledge" && <KnowledgeView refreshKey={refreshKey} />}
            {currentView === "graph" && <GraphView />}
            {currentView === "timeline" && <TimelineView />}
            {currentView === "insights" && <InsightsView />}
            {currentView === "settings" && <SettingsView />}
          </AnimatedOutlet>
          <ChatPanel />

          {/* Search Modal */}
          <SearchModal
            isOpen={searchOpen}
            onClose={() => setSearchOpen(false)}
            onSelect={handleSearchSelect}
          />

          {/* Knowledge Detail Modal */}
          <KnowledgeDetail
            itemId={selectedItemId}
            onClose={() => setSelectedItemId(null)}
            onDeleted={handleItemDeleted}
          />

          {/* Welcome Page */}
          {showWelcome && <WelcomePage onDismiss={handleDismissWelcome} />}

          {/* Shortcuts Help Panel */}
          <ShortcutsHelpPanel
            isOpen={showShortcutsHelp}
            onClose={() => setShowShortcutsHelp(false)}
          />

          {/* Keyboard Shortcuts Hint (first visit) */}
          <KeyboardShortcutsHint />
        </div>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
