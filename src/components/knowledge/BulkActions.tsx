interface BulkActionsProps {
  selectedCount: number;
  totalCount: number;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onDeleteSelected: () => void;
  onExportSelected: () => void;
  onTagSelected: () => void;
}

export function BulkActions({
  selectedCount,
  totalCount,
  onSelectAll,
  onDeselectAll,
  onDeleteSelected,
  onExportSelected,
  onTagSelected,
}: BulkActionsProps) {
  if (selectedCount === 0) return null;

  return (
    <div
      className="flex items-center gap-3 p-3 rounded-xl mb-4 animate-slideDown"
      style={{
        background: "linear-gradient(135deg, rgba(0, 212, 255, 0.1), rgba(168, 85, 247, 0.1))",
        border: "1px solid var(--cogni-border-active)",
      }}
    >
      <div className="flex items-center gap-2 flex-1">
        <span
          className="text-sm font-medium"
          style={{
            color: "var(--cogni-synapse-cyan)",
            fontFamily: "var(--font-display)",
          }}
        >
          {selectedCount} of {totalCount} selected
        </span>
        <button
          onClick={selectedCount === totalCount ? onDeselectAll : onSelectAll}
          className="text-xs px-2 py-0.5 rounded-md transition-colors"
          style={{
            color: "var(--cogni-text-muted)",
            fontFamily: "var(--font-display)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--cogni-bg-hover)";
            e.currentTarget.style.color = "var(--cogni-text-secondary)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "var(--cogni-text-muted)";
          }}
        >
          {selectedCount === totalCount ? "Deselect all" : "Select all"}
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onTagSelected}
          className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
          style={{
            background: "var(--cogni-bg-surface)",
            color: "var(--cogni-text-secondary)",
            fontFamily: "var(--font-display)",
            border: "1px solid var(--cogni-border)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = "var(--cogni-synapse-purple)";
            e.currentTarget.style.color = "var(--cogni-text-primary)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = "var(--cogni-border)";
            e.currentTarget.style.color = "var(--cogni-text-secondary)";
          }}
        >
          Tag
        </button>

        <button
          onClick={onExportSelected}
          className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
          style={{
            background: "var(--cogni-bg-surface)",
            color: "var(--cogni-text-secondary)",
            fontFamily: "var(--font-display)",
            border: "1px solid var(--cogni-border)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = "var(--cogni-synapse-cyan)";
            e.currentTarget.style.color = "var(--cogni-text-primary)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = "var(--cogni-border)";
            e.currentTarget.style.color = "var(--cogni-text-secondary)";
          }}
        >
          Export
        </button>

        <button
          onClick={onDeleteSelected}
          className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
          style={{
            background: "rgba(236, 72, 153, 0.15)",
            color: "var(--cogni-synapse-pink)",
            fontFamily: "var(--font-display)",
            border: "1px solid rgba(236, 72, 153, 0.2)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(236, 72, 153, 0.25)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(236, 72, 153, 0.15)";
          }}
        >
          Delete
        </button>
      </div>
    </div>
  );
}
