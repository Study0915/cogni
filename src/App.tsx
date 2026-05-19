import { Sidebar } from "./components/layout/Sidebar";
import { MainContent } from "./components/layout/MainContent";
import { ChatPanel } from "./components/layout/ChatPanel";

function App() {
  return (
    <div className="flex h-screen bg-gray-900 text-white">
      <Sidebar />
      <MainContent />
      <ChatPanel />
    </div>
  );
}

export default App;
