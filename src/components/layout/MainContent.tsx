import { useState, useCallback, useEffect } from "react";
import { useAppStore } from "../../stores/appStore";

export function MainContent() {
  const { currentView } = useAppStore();

  return (
    <main 
      className="flex-1 overflow-auto neural-grid"
      style={{ background: 'var(--cogni-bg-deep)' }}
    >
      <div className="p-8">
        {currentView === "knowledge" && <KnowledgeView />}
        {currentView === "graph" && <GraphView />}
        {currentView === "timeline" && <TimelineView />}
        {currentView === "settings" && <SettingsView />}
      </div>
    </main>
  );
}

function KnowledgeView() {
  const [isDragging, setIsDragging] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      setItems([]);
    } catch (error) {
      console.error("Failed to fetch items:", error);
    }
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setLoading(true);

    const files = Array.from(e.dataTransfer.files);
    console.log("Dropped files:", files);

    const newItems = files.map((file) => ({
      id: Date.now() + Math.random(),
      title: file.name,
      type: file.name.split('.').pop() || 'unknown',
      size: file.size,
      created_at: new Date().toISOString(),
    }));

    setItems((prev) => [...newItems, ...prev]);
    setLoading(false);
  }, []);

  const getFileIcon = (type: string) => {
    const icons: Record<string, string> = {
      pdf: '📄', md: '📝', py: '🐍', js: '📜',
      ts: '📘', rs: '🦀', go: '🔹', jpg: '🖼️',
      png: '🖼️', mp3: '🎵', mp4: '🎬',
    };
    return icons[type] || '📎';
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="animate-fadeIn">
      <div className="mb-8">
        <h2 
          className="text-3xl font-bold gradient-text mb-2"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Knowledge Base
        </h2>
        <p style={{ color: 'var(--cogni-text-secondary)' }}>
          Your personal repository of knowledge. Drop files to ingest them.
        </p>
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="relative mb-8 p-12 rounded-2xl border-2 border-dashed transition-all duration-300"
        style={{
          background: isDragging 
            ? 'linear-gradient(135deg, rgba(0, 212, 255, 0.1), rgba(168, 85, 247, 0.1))'
            : 'var(--cogni-bg-surface)',
          borderColor: isDragging ? 'var(--cogni-synapse-cyan)' : 'var(--cogni-border)',
          boxShadow: isDragging ? '0 0 40px rgba(0, 212, 255, 0.2)' : 'none',
          transform: isDragging ? 'scale(1.02)' : 'scale(1)',
        }}
      >
        <div className="text-center">
          <div 
            className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(168, 85, 247, 0.2))',
            }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--cogni-synapse-cyan)" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <p className="text-lg mb-2" style={{ color: 'var(--cogni-text-primary)', fontFamily: 'var(--font-display)' }}>
            {isDragging ? 'Drop to ingest' : 'Drag & drop files here'}
          </p>
          <p className="text-sm" style={{ color: 'var(--cogni-text-muted)' }}>
            Supports PDF, Markdown, Code, Audio, Video, Images
          </p>
        </div>
        {loading && <div className="absolute inset-0 rounded-2xl thinking-gradient opacity-50" />}
      </div>

      {items.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--cogni-text-primary)', fontFamily: 'var(--font-display)' }}>
            Recent Items
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item, index) => (
              <div
                key={item.id}
                className="p-4 rounded-xl hover-lift cursor-pointer animate-fadeIn"
                style={{
                  background: 'var(--cogni-bg-surface)',
                  border: '1px solid var(--cogni-border)',
                  animationDelay: `${index * 50}ms`,
                }}
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{getFileIcon(item.type)}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate" style={{ color: 'var(--cogni-text-primary)', fontFamily: 'var(--font-display)' }}>
                      {item.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(0, 212, 255, 0.1)', color: 'var(--cogni-synapse-cyan)', fontFamily: 'var(--font-mono)' }}>
                        {item.type}
                      </span>
                      <span className="text-xs" style={{ color: 'var(--cogni-text-muted)', fontFamily: 'var(--font-mono)' }}>
                        {formatFileSize(item.size)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {items.length === 0 && !loading && (
        <div className="text-center py-12">
          <p style={{ color: 'var(--cogni-text-muted)' }}>
            No knowledge items yet. Drop some files to get started.
          </p>
        </div>
      )}
    </div>
  );
}

function GraphView() {
  return (
    <div className="animate-fadeIn">
      <div className="mb-8">
        <h2 className="text-3xl font-bold gradient-text mb-2" style={{ fontFamily: 'var(--font-display)' }}>
          Knowledge Graph
        </h2>
        <p style={{ color: 'var(--cogni-text-secondary)' }}>
          Visualize connections between your knowledge items.
        </p>
      </div>
      <div className="h-[500px] rounded-2xl flex items-center justify-center" style={{ background: 'var(--cogni-bg-surface)', border: '1px solid var(--cogni-border)' }}>
        <div className="text-center">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--cogni-text-muted)" strokeWidth="1" className="mx-auto mb-4">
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
          <p style={{ color: 'var(--cogni-text-muted)' }}>Graph visualization will appear here</p>
          <p className="text-sm mt-2" style={{ color: 'var(--cogni-text-muted)' }}>Add knowledge items to see connections</p>
        </div>
      </div>
    </div>
  );
}

function TimelineView() {
  return (
    <div className="animate-fadeIn">
      <div className="mb-8">
        <h2 className="text-3xl font-bold gradient-text mb-2" style={{ fontFamily: 'var(--font-display)' }}>
          Timeline
        </h2>
        <p style={{ color: 'var(--cogni-text-secondary)' }}>View your knowledge acquisition over time.</p>
      </div>
      <div className="space-y-4">
        <div className="p-6 rounded-xl" style={{ background: 'var(--cogni-bg-surface)', border: '1px solid var(--cogni-border)' }}>
          <p style={{ color: 'var(--cogni-text-muted)' }}>Timeline view coming soon. Add knowledge items to see your learning journey.</p>
        </div>
      </div>
    </div>
  );
}

function SettingsView() {
  return (
    <div className="animate-fadeIn">
      <div className="mb-8">
        <h2 className="text-3xl font-bold gradient-text mb-2" style={{ fontFamily: 'var(--font-display)' }}>
          Settings
        </h2>
        <p style={{ color: 'var(--cogni-text-secondary)' }}>Configure your Cogni experience.</p>
      </div>
      <div className="space-y-4">
        <div className="p-6 rounded-xl" style={{ background: 'var(--cogni-bg-surface)', border: '1px solid var(--cogni-border)' }}>
          <h3 className="font-semibold mb-2" style={{ color: 'var(--cogni-text-primary)', fontFamily: 'var(--font-display)' }}>API Configuration</h3>
          <p className="text-sm" style={{ color: 'var(--cogni-text-secondary)' }}>Configure your LLM API keys (OpenAI, DeepSeek, Claude)</p>
        </div>
        <div className="p-6 rounded-xl" style={{ background: 'var(--cogni-bg-surface)', border: '1px solid var(--cogni-border)' }}>
          <h3 className="font-semibold mb-2" style={{ color: 'var(--cogni-text-primary)', fontFamily: 'var(--font-display)' }}>Appearance</h3>
          <p className="text-sm" style={{ color: 'var(--cogni-text-secondary)' }}>Customize the app appearance and theme</p>
        </div>
      </div>
    </div>
  );
}
