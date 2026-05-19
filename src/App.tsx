import { Sidebar } from "./components/layout/Sidebar";
import { MainContent } from "./components/layout/MainContent";
import { ChatPanel } from "./components/layout/ChatPanel";

function App() {
  return (
    <div 
      className="flex h-screen"
      style={{ 
        background: 'var(--cogni-bg-deep)',
        color: 'var(--cogni-text-primary)',
      }}
    >
      <Sidebar />
      <MainContent />
      <ChatPanel />
    </div>
  );
}

export default App;
