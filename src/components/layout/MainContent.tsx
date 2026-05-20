import { useState, useCallback, useEffect, useMemo } from "react";
import { useAppStore } from "../../stores/appStore";
import { invoke } from "@tauri-apps/api/core";
import { VirtualGrid } from "../ui/VirtualList";
import { itemCache } from "../../utils/cache";

interface KnowledgeItem {
  id: string;
  title: string;
  content_type: string;
  source_path?: string;
  created_at: string;
  size?: number;
}

interface ProcessingFile {
  name: string;
  progress: number;
  status: "pending" | "processing" | "done" | "error";
}

export function KnowledgeView() {
  const [isDragging, setIsDragging] = useState(false);
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingFiles, setProcessingFiles] = useState<ProcessingFile[]>([]);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const { setSelectedItemId } = useAppStore();

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/items");
      if (response.ok) {
        const data = await response.json();
        setItems(data);
      }
    } catch (error) {
      console.error("Failed to fetch items:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    // Initialize processing state
    const processing = files.map((f) => ({
      name: f.name,
      progress: 0,
      status: "pending" as const,
    }));
    setProcessingFiles(processing);

    // Process files one by one
    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // Update status to processing
      setProcessingFiles((prev) =>
        prev.map((f, idx) =>
          idx === i ? { ...f, status: "processing", progress: 50 } : f
        )
      );

      try {
        // Read file as base64
        const reader = new FileReader();
        const fileData = await new Promise<string>((resolve) => {
          reader.onload = () => {
            const base64 = (reader.result as string).split(",")[1];
            resolve(base64);
          };
          reader.readAsDataURL(file);
        });

        // Send to backend
        const response = await fetch("http://127.0.0.1:8000/api/ingest/file", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: file.name,
            content: fileData,
          }),
        });

        if (response.ok) {
          const result = await response.json();
          setProcessingFiles((prev) =>
            prev.map((f, idx) =>
              idx === i ? { ...f, status: "done", progress: 100 } : f
            )
          );
          // Add to items list
          setItems((prev) => [
            {
              id: result.id,
              title: result.title || file.name,
              content_type: result.content_type,
              created_at: new Date().toISOString(),
              size: file.size,
            },
            ...prev,
          ]);
        } else {
          throw new Error("Failed to ingest");
        }
      } catch (error) {
        console.error(`Failed to process ${file.name}:`, error);
        setProcessingFiles((prev) =>
          prev.map((f, idx) =>
            idx === i ? { ...f, status: "error" } : f
          )
        );
      }
    }

    // Clear processing state after a delay
    setTimeout(() => setProcessingFiles([]), 2000);
  }, []);

  const getFileIcon = (type: string) => {
    const icons: Record<string, string> = {
      pdf: "📄",
      markdown: "📝",
      code: "🐍",
      image: "🖼️",
      audio: "🎵",
      video: "🎬",
      web: "🌐",
    };
    return icons[type] || "📎";
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      pdf: "var(--cogni-synapse-pink)",
      markdown: "var(--cogni-synapse-cyan)",
      code: "var(--cogni-synapse-green)",
      image: "var(--cogni-synapse-purple)",
      audio: "#f59e0b",
    };
    return colors[type] || "var(--cogni-text-muted)";
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2
            className="text-3xl font-bold gradient-text mb-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Knowledge Base
          </h2>
          <p style={{ color: "var(--cogni-text-secondary)" }}>
            {items.length} items in your knowledge base
          </p>
        </div>
        <button
          className="px-4 py-2 rounded-xl transition-all"
          style={{
            background: "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))",
            color: "white",
            fontFamily: "var(--font-display)",
          }}
          onClick={() => document.getElementById("file-input")?.click()}
        >
          + Add Files
        </button>
        <input
          id="file-input"
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) {
              const event = {
                preventDefault: () => {},
                stopPropagation: () => {},
                dataTransfer: { files: Array.from(e.target.files) },
              } as any;
              handleDrop(event);
            }
          }}
        />
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="relative mb-8 rounded-2xl transition-all duration-300 overflow-hidden"
        style={{
          background: isDragging
            ? "linear-gradient(135deg, rgba(0, 212, 255, 0.1), rgba(168, 85, 247, 0.1))"
            : "var(--cogni-bg-surface)",
          border: `2px dashed ${isDragging ? "var(--cogni-synapse-cyan)" : "var(--cogni-border)"}`,
          minHeight: isDragging ? "200px" : "120px",
          boxShadow: isDragging ? "0 0 40px rgba(0, 212, 255, 0.2)" : "none",
        }}
      >
        <div className="flex flex-col items-center justify-center p-8">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
            style={{
              background: isDragging
                ? "linear-gradient(135deg, rgba(0, 212, 255, 0.3), rgba(168, 85, 247, 0.3))"
                : "var(--cogni-bg-elevated)",
              transform: isDragging ? "scale(1.1)" : "scale(1)",
              transition: "transform 0.3s ease",
            }}
          >
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke={isDragging ? "var(--cogni-synapse-cyan)" : "var(--cogni-text-muted)"}
              strokeWidth="2"
              style={{ transition: "all 0.3s ease" }}
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <p
            className="text-lg mb-2"
            style={{
              color: isDragging ? "var(--cogni-synapse-cyan)" : "var(--cogni-text-primary)",
              fontFamily: "var(--font-display)",
              fontWeight: 500,
            }}
          >
            {isDragging ? "Drop to ingest" : "Drag & drop files here"}
          </p>
          <p
            className="text-sm"
            style={{ color: "var(--cogni-text-muted)" }}
          >
            PDF, Markdown, Code, Images, Audio, Video
          </p>
        </div>

        {/* Processing indicator */}
        {processingFiles.length > 0 && (
          <div
            className="p-4"
            style={{ borderTop: "1px solid var(--cogni-border)" }}
          >
            {processingFiles.map((file, index) => (
              <div key={index} className="flex items-center gap-3 mb-2 last:mb-0">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className="text-sm truncate"
                      style={{
                        color: "var(--cogni-text-primary)",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      {file.name}
                    </span>
                    <span
                      className="text-xs"
                      style={{
                        color: file.status === "done"
                          ? "var(--cogni-synapse-green)"
                          : file.status === "error"
                          ? "var(--cogni-synapse-pink)"
                          : "var(--cogni-text-muted)",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      {file.status === "done"
                        ? "✓ Done"
                        : file.status === "error"
                        ? "✗ Error"
                        : `${file.progress}%`}
                    </span>
                  </div>
                  <div
                    className="h-1 rounded-full overflow-hidden"
                    style={{ background: "var(--cogni-bg-elevated)" }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${file.progress}%`,
                        background:
                          file.status === "error"
                            ? "var(--cogni-synapse-pink)"
                            : "linear-gradient(90deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))",
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Knowledge Items Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="p-5 rounded-xl thinking-gradient"
              style={{ height: "120px" }}
            />
          ))}
        </div>
      ) : items.length > 0 ? (
        items.length > 50 ? (
          // Use virtual scrolling for large lists
          <VirtualGrid
            items={items}
            columns={3}
            itemHeight={120}
            containerHeight={600}
            gap={16}
            renderItem={(item, index) => (
              <div
                className="p-5 rounded-xl hover-lift cursor-pointer"
                style={{
                  background: "var(--cogni-bg-surface)",
                  border: `1px solid ${selectedItem === item.id ? "var(--cogni-synapse-cyan)" : "var(--cogni-border)"}`,
                  boxShadow: selectedItem === item.id ? "0 0 20px rgba(0, 212, 255, 0.15)" : "none",
                }}
                onClick={() => {
                  setSelectedItem(item.id);
                  setSelectedItemId(item.id);
                }}
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${getTypeColor(item.content_type)}20` }}>
                    <span className="text-2xl">{getFileIcon(item.content_type)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate mb-1" style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}>
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: `${getTypeColor(item.content_type)}15`, color: getTypeColor(item.content_type), fontFamily: "var(--font-mono)" }}>
                        {item.content_type}
                      </span>
                      <span className="text-xs" style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}>
                        {formatDate(item.created_at)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          />
        ) : (
          // Regular grid for smaller lists
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item, index) => (
              <div
                key={item.id}
                className="p-5 rounded-xl hover-lift cursor-pointer animate-fadeIn"
                style={{
                  background: "var(--cogni-bg-surface)",
                  border: `1px solid ${selectedItem === item.id ? "var(--cogni-synapse-cyan)" : "var(--cogni-border)"}`,
                  animationDelay: `${index * 50}ms`,
                  boxShadow: selectedItem === item.id ? "0 0 20px rgba(0, 212, 255, 0.15)" : "none",
                }}
                onClick={() => {
                  setSelectedItem(item.id);
                  setSelectedItemId(item.id);
                }}
                onMouseEnter={(e) => {
                  if (selectedItem !== item.id) {
                    e.currentTarget.style.borderColor = "var(--cogni-border-active)";
                    e.currentTarget.style.transform = "translateY(-2px)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedItem !== item.id) {
                    e.currentTarget.style.borderColor = "var(--cogni-border)";
                    e.currentTarget.style.transform = "translateY(0)";
                  }
                }}
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${getTypeColor(item.content_type)}20` }}>
                    <span className="text-2xl">{getFileIcon(item.content_type)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate mb-1" style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}>
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: `${getTypeColor(item.content_type)}15`, color: getTypeColor(item.content_type), fontFamily: "var(--font-mono)" }}>
                        {item.content_type}
                      </span>
                      <span className="text-xs" style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}>
                        {formatDate(item.created_at)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Empty State */
        <div className="text-center py-16">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6"
            style={{
              background: "linear-gradient(135deg, rgba(0, 212, 255, 0.1), rgba(168, 85, 247, 0.1))",
            }}
          >
            <svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--cogni-synapse-cyan)"
              strokeWidth="1.5"
            >
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
          </div>
          <h3
            className="text-xl font-semibold mb-2"
            style={{
              color: "var(--cogni-text-primary)",
              fontFamily: "var(--font-display)",
            }}
          >
            Your knowledge base is empty
          </h3>
          <p
            className="mb-6"
            style={{ color: "var(--cogni-text-secondary)" }}
          >
            Drop some files here to get started
          </p>
          <button
            className="px-6 py-3 rounded-xl transition-all"
            style={{
              background: "var(--cogni-bg-surface)",
              color: "var(--cogni-text-primary)",
              fontFamily: "var(--font-display)",
              border: "1px solid var(--cogni-border)",
            }}
            onClick={() => document.getElementById("file-input")?.click()}
          >
            Browse Files
          </button>
        </div>
      )}
    </div>
  );
}
