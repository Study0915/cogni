import { useState, useEffect } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import { KnowledgeView } from "./components/layout/MainContent";
import { ChatPanel } from "./components/layout/ChatPanel";
import { SearchModal } from "./components/search/SearchModal";
import { KnowledgeDetail } from "./components/knowledge/KnowledgeDetail";
import { WelcomePage } from "./components/welcome/WelcomePage";
import { ToastProvider } from "./components/ui/Toast";
import { useAppStore } from "./stores/appStore";

function App() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);
  const { toggleChat } = useAppStore();

  // Check if first visit
  useEffect(() => {
    const hasVisited = localStorage.getItem("cogni-visited");
    if (!hasVisited) {
      setShowWelcome(true);
    }
  }, []);

  const handleDismissWelcome = () => {
    setShowWelcome(false);
    localStorage.setItem("cogni-visited", "true");
  };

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
        // TODO: Open new item dialog
      }
      // Escape: Close modals
      if (e.key === "Escape") {
        if (searchOpen) {
          setSearchOpen(false);
        } else if (selectedItemId) {
          setSelectedItemId(null);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleChat, searchOpen, selectedItemId]);

  const handleSearchSelect = (item: any) => {
    setSelectedItemId(item.id);
  };

  return (
    <ToastProvider>
      <div
        className="flex h-screen"
        style={{
          background: "var(--cogni-bg-deep)",
          color: "var(--cogni-text-primary)",
        }}
      >
        <Sidebar />
        <KnowledgeView />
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
        />

        {/* Welcome Page */}
        {showWelcome && <WelcomePage onDismiss={handleDismissWelcome} />}
      </div>
    </ToastProvider>
  );
}

export default App;
