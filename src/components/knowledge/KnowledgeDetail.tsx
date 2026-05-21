import { useState, useEffect } from "react";
import { API_ENDPOINTS } from "../../config/api";
import { get, ApiError } from "../../utils/apiClient";

interface KnowledgeItem {
  id: string;
  title: string;
  content_type: string;
  source_path?: string;
  extracted_text?: string;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
  chunks?: Array<{
    id: string;
    content: string;
    chunk_index: number;
  }>;
}

interface KnowledgeDetailProps {
  itemId: string | null;
  onClose: () => void;
}

export function KnowledgeDetail({ itemId, onClose }: KnowledgeDetailProps) {
  const [item, setItem] = useState<KnowledgeItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"content" | "chunks" | "metadata">("content");

  useEffect(() => {
    if (itemId) {
      loadItem(itemId);
    }
  }, [itemId]);

  const loadItem = async (id: string) => {
    setLoading(true);
    try {
      const data = await get<KnowledgeItem>(API_ENDPOINTS.item(id));
      setItem(data);
    } catch (error) {
      console.error("Failed to load item:", error);
      if (error instanceof ApiError) {
        // Handle specific API errors
      }
    } finally {
      setLoading(false);
    }
  };

  const getFileIcon = (type: string) => {
    const icons: Record<string, string> = {
      pdf: "📄",
      markdown: "📝",
      code: "🐍",
      image: "🖼️",
      audio: "🎵",
      video: "🎬",
    };
    return icons[type] || "📎";
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (!itemId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0"
        style={{ background: "rgba(0, 0, 0, 0.5)", backdropFilter: "blur(4px)" }}
      />

      {/* Modal */}
      <div
        className="relative w-full max-w-4xl max-h-[80vh] rounded-2xl overflow-hidden animate-fadeIn"
        style={{
          background: "var(--cogni-bg-surface)",
          border: "1px solid var(--cogni-border)",
          boxShadow: "0 0 40px rgba(0, 212, 255, 0.2)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between p-6"
          style={{ borderBottom: "1px solid var(--cogni-border)" }}
        >
          <div className="flex items-center gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{
                background: "linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(168, 85, 247, 0.2))",
              }}
            >
              <span className="text-2xl">{getFileIcon(item?.content_type || "")}</span>
            </div>
            <div>
              <h2
                className="text-xl font-semibold"
                style={{
                  color: "var(--cogni-text-primary)",
                  fontFamily: "var(--font-display)",
                }}
              >
                {loading ? "Loading..." : item?.title || "Untitled"}
              </h2>
              {!loading && item && (
                <p
                  className="text-sm"
                  style={{
                    color: "var(--cogni-text-muted)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {item.content_type} • Created {formatDate(item.created_at)}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg transition-colors"
            style={{ color: "var(--cogni-text-secondary)" }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--cogni-bg-hover)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div
          className="flex gap-1 p-2 mx-6 mt-4 rounded-xl"
          style={{ background: "var(--cogni-bg-elevated)" }}
        >
          {(["content", "chunks", "metadata"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="flex-1 px-4 py-2 rounded-lg transition-all capitalize"
              style={{
                background: activeTab === tab ? "var(--cogni-bg-surface)" : "transparent",
                color: activeTab === tab ? "var(--cogni-text-primary)" : "var(--cogni-text-secondary)",
                fontFamily: "var(--font-display)",
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 overflow-auto" style={{ maxHeight: "calc(80vh - 200px)" }}>
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 rounded-xl thinking-gradient" />
              ))}
            </div>
          ) : (
            <>
              {activeTab === "content" && (
                <div
                  className="p-6 rounded-xl"
                  style={{
                    background: "var(--cogni-bg-elevated)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "14px",
                    lineHeight: "1.8",
                    color: "var(--cogni-text-primary)",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {item?.extracted_text || "No content available"}
                </div>
              )}

              {activeTab === "chunks" && (
                <div className="space-y-3">
                  {(item?.chunks || []).map((chunk) => (
                    <div
                      key={chunk.id}
                      className="p-4 rounded-xl"
                      style={{
                        background: "var(--cogni-bg-elevated)",
                        border: "1px solid var(--cogni-border)",
                      }}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span
                          className="text-xs px-2 py-0.5 rounded-full"
                          style={{
                            background: "rgba(168, 85, 247, 0.1)",
                            color: "var(--cogni-synapse-purple)",
                            fontFamily: "var(--font-mono)",
                          }}
                        >
                          Chunk {chunk.chunk_index + 1}
                        </span>
                      </div>
                      <p
                        className="text-sm"
                        style={{
                          color: "var(--cogni-text-secondary)",
                          fontFamily: "var(--font-mono)",
                          lineHeight: "1.6",
                        }}
                      >
                        {chunk.content}
                      </p>
                    </div>
                  ))}
                  {(!item?.chunks || item.chunks.length === 0) && (
                    <p style={{ color: "var(--cogni-text-muted)" }}>
                      No chunks available
                    </p>
                  )}
                </div>
              )}

              {activeTab === "metadata" && (
                <div
                  className="p-6 rounded-xl"
                  style={{
                    background: "var(--cogni-bg-elevated)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "14px",
                  }}
                >
                  <pre style={{ color: "var(--cogni-text-secondary)" }}>
                    {JSON.stringify(item?.metadata || {}, null, 2)}
                  </pre>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
