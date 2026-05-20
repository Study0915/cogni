import { useState, useEffect } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import { MainContent } from "./components/layout/MainContent";
import { ChatPanel } from "./components/layout/ChatPanel";
import { SearchModal } from "./components/search/SearchModal";
import { KnowledgeDetail } from "./components/knowledge/KnowledgeDetail";
import { useAppStore } from "./stores/appStore";

function App() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const { toggleChat } = useAppStore();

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
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleChat]);

  const handleSearchSelect = (item: any) => {
    setSelectedItemId(item.id);
  };

  return (
    <div
      className="flex h-screen"
      style={{
        background: "var(--cogni-bg-deep)",
        color: "var(--cogni-text-primary)",
      }}
    >
      <Sidebar />
      <MainContent />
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
    </div>
  );
}

export default App;
