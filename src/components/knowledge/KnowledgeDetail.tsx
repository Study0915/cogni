import { useState, useEffect } from "react";
import { API_ENDPOINTS } from "../../config/api";
import { get, del, post, ApiError } from "../../utils/apiClient";
import { useToast } from "../ui/Toast";
import { TagSelector } from "./TagSelector";

interface Tag {
  id: string;
  name: string;
  color: string;
  count: number;
}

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
  onDeleted?: () => void;
}

export function KnowledgeDetail({ itemId, onClose, onDeleted }: KnowledgeDetailProps) {
  const [item, setItem] = useState<KnowledgeItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"content" | "chunks" | "tags" | "metadata">("content");
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [savingTags, setSavingTags] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    if (itemId) {
      loadItem(itemId);
      loadAvailableTags();
    }
  }, [itemId]);

  const loadItem = async (id: string) => {
    setLoading(true);
    try {
      const data = await get<KnowledgeItem>(API_ENDPOINTS.item(id));
      setItem(data);
      setTags(data.metadata?.tags || []);
    } catch (error) {
      console.error("Failed to load item:", error);
      if (error instanceof ApiError) {
        addToast("error", `Failed to load item: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableTags = async () => {
    try {
      const data = await get<Tag[]>(API_ENDPOINTS.tags);
      setAvailableTags(data);
    } catch {
      // Tags not available
    }
  };

  const handleDelete = async () => {
    if (!itemId) return;
    setDeleting(true);
    try {
      await del(API_ENDPOINTS.item(itemId));
      addToast("success", "Item deleted successfully");
      setShowDeleteConfirm(false);
      onDeleted?.();
      onClose();
    } catch (error) {
      console.error("Failed to delete item:", error);
      addToast("error", error instanceof ApiError ? error.message : "Failed to delete item");
    } finally {
      setDeleting(false);
    }
  };

  const handleTagsChange = async (newTags: string[]) => {
    if (!itemId) return;
    setSavingTags(true);
    try {
      // Remove tags that are no longer selected
      for (const tag of tags) {
        if (!newTags.includes(tag)) {
          await del(API_ENDPOINTS.tagDelete(itemId, tag));
        }
      }
      // Add new tags
      for (const tag of newTags) {
        if (!tags.includes(tag)) {
          await post(API_ENDPOINTS.tagItem(itemId), { name: tag });
        }
      }
      setTags(newTags);
      addToast("success", "Tags updated");
    } catch (error) {
      console.error("Failed to update tags:", error);
      addToast("error", "Failed to update tags");
    } finally {
      setSavingTags(false);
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
      web: "#3b82f6",
    };
    return colors[type] || "var(--cogni-text-muted)";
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
              style={{ background: `${getTypeColor(item?.content_type || "")}20` }}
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
                <div className="flex items-center gap-3">
                  <span
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{
                      background: `${getTypeColor(item.content_type)}15`,
                      color: getTypeColor(item.content_type),
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    {item.content_type}
                  </span>
                  <span
                    className="text-sm"
                    style={{
                      color: "var(--cogni-text-muted)",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    Created {formatDate(item.created_at)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Delete Button */}
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="p-2 rounded-lg transition-colors"
              style={{ color: "var(--cogni-text-secondary)" }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(236, 72, 153, 0.1)";
                e.currentTarget.style.color = "var(--cogni-synapse-pink)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.color = "var(--cogni-text-secondary)";
              }}
              title="Delete item"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </button>

            {/* Close Button */}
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
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          className="flex gap-1 p-2 mx-6 mt-4 rounded-xl"
          style={{ background: "var(--cogni-bg-elevated)" }}
        >
          {(["content", "chunks", "tags", "metadata"] as const).map((tab) => (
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

              {activeTab === "tags" && (
                <div className="space-y-4">
                  <div>
                    <h3
                      className="text-sm font-medium mb-2"
                      style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}
                    >
                      Item Tags
                    </h3>
                    <p
                      className="text-xs mb-4"
                      style={{ color: "var(--cogni-text-muted)" }}
                    >
                      Add or remove tags to organize your knowledge items
                    </p>
                    <TagSelector
                      selectedTags={tags}
                      onChange={handleTagsChange}
                      availableTags={availableTags}
                      placeholder="Add tags..."
                      allowCreate={true}
                    />
                    {savingTags && (
                      <p
                        className="text-xs mt-2 flex items-center gap-2"
                        style={{ color: "var(--cogni-synapse-cyan)" }}
                      >
                        <div className="spinner" style={{ width: "12px", height: "12px" }} />
                        Saving tags...
                      </p>
                    )}
                  </div>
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

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center"
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div
            className="absolute inset-0"
            style={{ background: "rgba(0, 0, 0, 0.6)" }}
          />
          <div
            className="relative w-full max-w-md p-6 rounded-2xl animate-scaleIn"
            style={{
              background: "var(--cogni-bg-surface)",
              border: "1px solid var(--cogni-border)",
              boxShadow: "0 0 40px rgba(236, 72, 153, 0.2)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{ background: "rgba(236, 72, 153, 0.15)" }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--cogni-synapse-pink)" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </div>
              <div>
                <h3
                  className="font-semibold"
                  style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}
                >
                  Delete Item
                </h3>
                <p
                  className="text-sm"
                  style={{ color: "var(--cogni-text-secondary)" }}
                >
                  This action cannot be undone
                </p>
              </div>
            </div>

            <p
              className="text-sm mb-6"
              style={{ color: "var(--cogni-text-secondary)" }}
            >
              Are you sure you want to delete <strong style={{ color: "var(--cogni-text-primary)" }}>{item?.title}</strong>? 
              All associated chunks and embeddings will be permanently removed.
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
                style={{
                  background: "var(--cogni-bg-elevated)",
                  color: "var(--cogni-text-primary)",
                  fontFamily: "var(--font-display)",
                  border: "1px solid var(--cogni-border)",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
                style={{
                  background: "linear-gradient(135deg, var(--cogni-synapse-pink), #ef4444)",
                  color: "white",
                  fontFamily: "var(--font-display)",
                }}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
