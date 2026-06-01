import { useState, useCallback, useEffect } from "react";
import { useAppStore, KnowledgeItem } from "../../stores/appStore";
import { VirtualGrid } from "../ui/VirtualList";
import { API_ENDPOINTS } from "../../config/api";
import { get, uploadFile, ApiError } from "../../utils/apiClient";
import { useToast } from "../ui/Toast";
import { ProgressBar } from "../ui/ProgressBar";
import { LoadingOverlay } from "../ui/LoadingOverlay";

interface Tag {
  id: string;
  name: string;
  color: string;
  count: number;
}

interface ProcessingFile {
  name: string;
  progress: number;
  status: "pending" | "processing" | "done" | "error";
}

interface KnowledgeViewProps {
  refreshKey?: number;
}

export function KnowledgeView({ refreshKey = 0 }: KnowledgeViewProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingFiles, setProcessingFiles] = useState<ProcessingFile[]>([]);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const { setSelectedItemId } = useAppStore();
  const { addToast } = useToast();

  useEffect(() => {
    fetchItems();
    fetchTags();
  }, []);

  useEffect(() => {
    fetchItems();
  }, [refreshKey]);

  const fetchItems = async () => {
    try {
      const data = await get<KnowledgeItem[]>(API_ENDPOINTS.items);
      setItems(data);
    } catch (error) {
      console.error("Failed to fetch items:", error);
      if (error instanceof ApiError) {
        addToast("error", `Failed to load items: ${error.message}`);
      } else {
        addToast("error", "Failed to load items. Please check if the backend is running.");
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchTags = async () => {
    try {
      const data = await get<Tag[]>(API_ENDPOINTS.tags);
      setTags(data);
    } catch {
      // Tags not available yet
    }
  };

  const filteredItems = selectedTag
    ? items.filter((item) => {
        const itemTags = (item.metadata?.tags as string[]) || [];
        return itemTags.includes(selectedTag);
      })
    : items;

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

  const processFiles = useCallback(async (files: File[]) => {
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
        // Upload file using API client
        const result = await uploadFile<{ id: string; title: string; content_type: string }>(
          API_ENDPOINTS.ingestFile,
          file
        );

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
      } catch (error) {
        console.error(`Failed to process ${file.name}:`, error);
        setProcessingFiles((prev) =>
          prev.map((f, idx) =>
            idx === i ? { ...f, status: "error" } : f
          )
        );
        if (error instanceof ApiError) {
          addToast("error", `Failed to process ${file.name}: ${error.message}`);
        } else {
          addToast("error", `Failed to process ${file.name}`);
        }
      }
    }

    // Clear processing state after a delay
    setTimeout(() => setProcessingFiles([]), 2000);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    await processFiles(files);
  }, [processFiles]);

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
            {filteredItems.length} items{selectedTag ? ` tagged "${selectedTag}"` : ""} in your knowledge base
          </p>
        </div>
        <button
          className="px-4 py-2 rounded-xl transition-all group relative"
          style={{
            background: "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))",
            color: "white",
            fontFamily: "var(--font-display)",
          }}
          onClick={() => document.getElementById("file-input")?.click()}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "scale(1.02)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "scale(1)";
          }}
        >
          + Add Files
          <span className="absolute -top-2 -right-2 text-[10px] px-1.5 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: "var(--cogni-bg-surface)", color: "var(--cogni-synapse-cyan)", fontFamily: "var(--font-mono)", border: "1px solid var(--cogni-border)" }}>
            Ctrl+N
          </span>
        </button>
        <input
          id="file-input"
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) {
              const files = Array.from(e.target.files);
              processFiles(files);
            }
          }}
        />
      </div>

      {/* Tag Filter Bar */}
      {tags.length > 0 && (
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
          <button
            onClick={() => setSelectedTag(null)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap"
            style={{
              background: !selectedTag ? "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))" : "var(--cogni-bg-elevated)",
              color: !selectedTag ? "white" : "var(--cogni-text-secondary)",
              fontFamily: "var(--font-mono)",
              border: `1px solid ${!selectedTag ? "transparent" : "var(--cogni-border)"}`,
            }}
          >
            All
          </button>
          {tags.map((tag) => (
            <button
              key={tag.id}
              onClick={() => setSelectedTag(selectedTag === tag.name ? null : tag.name)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap flex items-center gap-1.5"
              style={{
                background: selectedTag === tag.name ? `${tag.color}20` : "var(--cogni-bg-elevated)",
                color: selectedTag === tag.name ? tag.color : "var(--cogni-text-secondary)",
                fontFamily: "var(--font-mono)",
                border: `1px solid ${selectedTag === tag.name ? tag.color : "var(--cogni-border)"}`,
              }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ background: tag.color }}
              />
              {tag.name}
              <span
                className="text-[10px] px-1 py-0.5 rounded"
                style={{ background: "var(--cogni-bg-hover)" }}
              >
                {tag.count}
              </span>
            </button>
          ))}
        </div>
      )}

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
            className="p-4 space-y-3"
            style={{ borderTop: "1px solid var(--cogni-border)" }}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="spinner-gradient" style={{ width: "14px", height: "14px" }} />
              <span
                className="text-xs font-medium"
                style={{
                  color: "var(--cogni-synapse-cyan)",
                  fontFamily: "var(--font-display)",
                }}
              >
                Processing {processingFiles.length} file{processingFiles.length > 1 ? "s" : ""}
              </span>
            </div>
            {processingFiles.map((file, index) => (
              <div key={index} className="flex items-center gap-3">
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
                  <ProgressBar
                    progress={file.progress}
                    variant={file.status === "error" ? "error" : file.status === "done" ? "success" : "gradient"}
                    size="sm"
                    animated={file.status === "pending" || file.status === "processing"}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Knowledge Items Grid */}
      {loading ? (
        <LoadingOverlay isVisible={true} message="Loading knowledge base..." />
      ) : filteredItems.length > 0 ? (
        filteredItems.length > 50 ? (
          // Use virtual scrolling for large lists
          <VirtualGrid
            items={filteredItems}
            columns={3}
            itemHeight={120}
            containerHeight={600}
            gap={16}
            renderItem={(item) => (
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
            {filteredItems.map((item, index) => (
              <div
                key={item.id}
                className="p-5 rounded-xl hover-lift cursor-pointer"
                style={{
                  background: "var(--cogni-bg-surface)",
                  border: `1px solid ${selectedItem === item.id ? "var(--cogni-synapse-cyan)" : "var(--cogni-border)"}`,
                  boxShadow: selectedItem === item.id ? "0 0 20px rgba(0, 212, 255, 0.15)" : "none",
                  animation: `listItemEnter 0.3s ease-out ${index * 40}ms both`,
                }}
                onClick={() => {
                  setSelectedItem(item.id);
                  setSelectedItemId(item.id);
                }}
                onMouseEnter={(e) => {
                  if (selectedItem !== item.id) {
                    e.currentTarget.style.borderColor = "var(--cogni-border-active)";
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.boxShadow = "0 4px 20px rgba(0, 0, 0, 0.2)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedItem !== item.id) {
                    e.currentTarget.style.borderColor = "var(--cogni-border)";
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "none";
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
