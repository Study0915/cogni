import { useState, useEffect } from "react";
import { API_ENDPOINTS } from "../../config/api";
import { get } from "../../utils/apiClient";
import { useToast } from "../ui/Toast";

interface Tag {
  id: string;
  name: string;
  color: string;
  count: number;
}

export function TagManager() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#00d4ff");
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("");
  const { addToast } = useToast();

  const tagColors = [
    "#00d4ff", "#a855f7", "#ec4899", "#10b981",
    "#f59e0b", "#ef4444", "#3b82f6", "#8b5cf6",
    "#06b6d4", "#d946ef", "#f97316", "#22c55e",
  ];

  useEffect(() => {
    loadTags();
  }, []);

  const loadTags = async () => {
    try {
      const data = await get<Tag[]>(API_ENDPOINTS.tags);
      setTags(data);
    } catch {
      // Tags not yet loaded
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTag = async () => {
    const name = newTagName.trim();
    if (!name) return;

    // Tags are created via adding them to items, but we can simulate
    // creating an empty tag entry by adding it to our local list
    const id = name.toLowerCase().replace(/\s+/g, "-");
    if (tags.some((t) => t.id === id)) {
      addToast("warning", "Tag already exists");
      return;
    }

    setTags((prev) => [
      ...prev,
      { id, name, color: newTagColor, count: 0 },
    ]);
    setNewTagName("");
    addToast("success", `Tag "${name}" created`);
  };

  const handleDeleteTag = (tag: Tag) => {
    setTags((prev) => prev.filter((t) => t.id !== tag.id));
    addToast("info", `Tag "${tag.name}" removed from list`);
  };

  const handleStartEdit = (tag: Tag) => {
    setEditingTag(tag.id);
    setEditName(tag.name);
    setEditColor(tag.color);
  };

  const handleSaveEdit = () => {
    if (!editingTag || !editName.trim()) return;

    const newId = editName.trim().toLowerCase().replace(/\s+/g, "-");
    setTags((prev) =>
      prev.map((t) =>
        t.id === editingTag
          ? { ...t, id: newId, name: editName.trim(), color: editColor }
          : t
      )
    );
    setEditingTag(null);
    addToast("success", "Tag updated");
  };

  const handleCancelEdit = () => {
    setEditingTag(null);
  };

  return (
    <div
      className="p-6 rounded-xl mb-6"
      style={{
        background: "var(--cogni-bg-surface)",
        border: "1px solid var(--cogni-border)",
      }}
    >
      <div className="flex items-center gap-3 mb-4">
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center"
          style={{
            background: "linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(236, 72, 153, 0.2))",
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--cogni-synapse-pink)"
            strokeWidth="2"
          >
            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
            <line x1="7" y1="7" x2="7.01" y2="7" />
          </svg>
        </div>
        <div>
          <h3
            className="font-semibold"
            style={{
              color: "var(--cogni-text-primary)",
              fontFamily: "var(--font-display)",
            }}
          >
            Tag Manager
          </h3>
          <p className="text-sm" style={{ color: "var(--cogni-text-secondary)" }}>
            Create and manage tags for organizing knowledge
          </p>
        </div>
      </div>

      {/* Create new tag */}
      <div className="flex items-center gap-3 mb-4">
        <input
          type="text"
          value={newTagName}
          onChange={(e) => setNewTagName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleCreateTag();
          }}
          placeholder="New tag name..."
          className="flex-1 px-3 py-2 rounded-lg text-sm focus:outline-none"
          style={{
            background: "var(--cogni-bg-elevated)",
            color: "var(--cogni-text-primary)",
            fontFamily: "var(--font-display)",
            border: "1px solid var(--cogni-border)",
          }}
        />
        <div className="flex gap-1">
          {tagColors.slice(0, 6).map((color) => (
            <button
              key={color}
              onClick={() => setNewTagColor(color)}
              className="w-7 h-7 rounded-full transition-all"
              style={{
                background: color,
                border: newTagColor === color ? "2px solid white" : "2px solid transparent",
                transform: newTagColor === color ? "scale(1.2)" : "scale(1)",
              }}
            />
          ))}
        </div>
        <button
          onClick={handleCreateTag}
          disabled={!newTagName.trim()}
          className="px-3 py-2 rounded-lg text-sm font-medium transition-all"
          style={{
            background: newTagName.trim()
              ? "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))"
              : "var(--cogni-bg-elevated)",
            color: newTagName.trim() ? "white" : "var(--cogni-text-muted)",
            fontFamily: "var(--font-display)",
            opacity: newTagName.trim() ? 1 : 0.5,
          }}
        >
          Create
        </button>
      </div>

      {/* Tags list */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-10 rounded-lg thinking-gradient"
            />
          ))}
        </div>
      ) : tags.length > 0 ? (
        <div className="space-y-2">
          {tags.map((tag) => (
            <div
              key={tag.id}
              className="flex items-center gap-3 px-3 py-2 rounded-lg transition-all"
              style={{
                background: "var(--cogni-bg-elevated)",
                border: "1px solid var(--cogni-border)",
              }}
            >
              {editingTag === tag.id ? (
                <>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 px-2 py-1 rounded text-sm focus:outline-none"
                    style={{
                      background: "var(--cogni-bg-surface)",
                      color: "var(--cogni-text-primary)",
                      fontFamily: "var(--font-display)",
                      border: "1px solid var(--cogni-border)",
                    }}
                    autoFocus
                  />
                  <div className="flex gap-1">
                    {tagColors.slice(0, 4).map((color) => (
                      <button
                        key={color}
                        onClick={() => setEditColor(color)}
                        className="w-5 h-5 rounded-full transition-all"
                        style={{
                          background: color,
                          border: editColor === color ? "2px solid white" : "2px solid transparent",
                          transform: editColor === color ? "scale(1.15)" : "scale(1)",
                        }}
                      />
                    ))}
                  </div>
                  <button
                    onClick={handleSaveEdit}
                    className="text-xs px-2 py-1 rounded"
                    style={{
                      color: "var(--cogni-synapse-green)",
                      fontFamily: "var(--font-display)",
                    }}
                  >
                    Save
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="text-xs px-2 py-1 rounded"
                    style={{
                      color: "var(--cogni-text-muted)",
                      fontFamily: "var(--font-display)",
                    }}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ background: tag.color }}
                  />
                  <span
                    className="flex-1 text-sm"
                    style={{
                      color: "var(--cogni-text-primary)",
                      fontFamily: "var(--font-display)",
                    }}
                  >
                    {tag.name}
                  </span>
                  <span
                    className="text-xs"
                    style={{
                      color: "var(--cogni-text-muted)",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    {tag.count} items
                  </span>
                  <button
                    onClick={() => handleStartEdit(tag)}
                    className="p-1 rounded transition-colors"
                    style={{ color: "var(--cogni-text-muted)" }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = "var(--cogni-text-primary)";
                      e.currentTarget.style.background = "var(--cogni-bg-hover)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = "var(--cogni-text-muted)";
                      e.currentTarget.style.background = "transparent";
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDeleteTag(tag)}
                    className="p-1 rounded transition-colors"
                    style={{ color: "var(--cogni-text-muted)" }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = "var(--cogni-synapse-pink)";
                      e.currentTarget.style.background = "var(--cogni-bg-hover)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = "var(--cogni-text-muted)";
                      e.currentTarget.style.background = "transparent";
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-6">
          <p style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-display)" }}>
            No tags yet. Create your first tag above.
          </p>
        </div>
      )}
    </div>
  );
}
