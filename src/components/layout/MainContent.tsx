import { useAppStore } from "../../stores/appStore";

export function MainContent() {
  const { currentView } = useAppStore();

  return (
    <main className="flex-1 overflow-auto bg-gray-900 p-6">
      {currentView === "knowledge" && <KnowledgeView />}
      {currentView === "graph" && <GraphView />}
      {currentView === "timeline" && <TimelineView />}
      {currentView === "settings" && <SettingsView />}
    </main>
  );
}

function KnowledgeView() {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Knowledge Base</h2>
      <p className="text-gray-400">
        Your knowledge items will appear here. Drag and drop files to add them.
      </p>
      <div className="mt-8 p-8 border-2 border-dashed border-gray-600 rounded-lg text-center">
        <p className="text-gray-500">
          Drag & drop files here or click to browse
        </p>
        <p className="text-sm text-gray-600 mt-2">
          Supports PDF, Markdown, Code files, Audio, Video, Images
        </p>
      </div>
    </div>
  );
}

function GraphView() {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Knowledge Graph</h2>
      <p className="text-gray-400">
        Visualize connections between your knowledge items.
      </p>
      <div className="mt-8 h-96 bg-gray-800 rounded-lg flex items-center justify-center">
        <p className="text-gray-500">Graph visualization will appear here</p>
      </div>
    </div>
  );
}

function TimelineView() {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Timeline</h2>
      <p className="text-gray-400">
        View your knowledge acquisition over time.
      </p>
      <div className="mt-8 space-y-4">
        <div className="p-4 bg-gray-800 rounded-lg">
          <p className="text-gray-500">Timeline items will appear here</p>
        </div>
      </div>
    </div>
  );
}

function SettingsView() {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Settings</h2>
      <div className="space-y-6">
        <div className="p-4 bg-gray-800 rounded-lg">
          <h3 className="font-semibold mb-2">API Configuration</h3>
          <p className="text-gray-400 text-sm">
            Configure your LLM API keys (OpenAI, DeepSeek, Claude)
          </p>
        </div>
        <div className="p-4 bg-gray-800 rounded-lg">
          <h3 className="font-semibold mb-2">Appearance</h3>
          <p className="text-gray-400 text-sm">Customize the app appearance</p>
        </div>
      </div>
    </div>
  );
}
