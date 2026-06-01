import { useState } from "react";
import { API_ENDPOINTS } from "../../config/api";
import { get, ApiError } from "../../utils/apiClient";
import { useToast } from "../ui/Toast";

interface ExportItem {
  id: string;
  title: string;
  content_type: string;
  source_path?: string;
  extracted_text?: string;
  metadata?: Record<string, unknown>;
  created_at?: string;
  updated_at?: string;
  chunks?: Array<{ content: string; chunk_index: number }>;
}

interface ExportData {
  version: string;
  exported_at: string;
  item_count: number;
  items: ExportItem[];
}

export function ExportData() {
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const { addToast } = useToast();

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportAsJSON = async () => {
    setExporting(true);
    setProgress(30);
    try {
      const data = await get<ExportData>(API_ENDPOINTS.itemsExport);
      setProgress(80);
      const json = JSON.stringify(data, null, 2);
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      downloadFile(json, `cogni-export-${timestamp}.json`, "application/json");
      setProgress(100);
      addToast("success", `Exported ${data.item_count} items as JSON`);
    } catch (error) {
      addToast("error", error instanceof ApiError ? error.message : "Export failed");
    } finally {
      setExporting(false);
      setProgress(0);
    }
  };

  const exportAsCSV = async () => {
    setExporting(true);
    setProgress(30);
    try {
      const data = await get<ExportData>(API_ENDPOINTS.itemsExport);
      setProgress(70);

      const headers = ["id", "title", "content_type", "source_path", "extracted_text", "tags", "created_at", "updated_at"];
      const rows = data.items.map((item) => {
        const tags = (item.metadata?.tags as string[])?.join("; ") || "";
        return [
          item.id,
          `"${(item.title || "").replace(/"/g, '""')}"`,
          item.content_type,
          `"${(item.source_path || "").replace(/"/g, '""')}"`,
          `"${(item.extracted_text || "").replace(/"/g, '""').replace(/\n/g, " ")}"`,
          `"${tags}"`,
          item.created_at || "",
          item.updated_at || "",
        ].join(",");
      });

      const csv = [headers.join(","), ...rows].join("\n");
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      downloadFile(csv, `cogni-export-${timestamp}.csv`, "text/csv");
      setProgress(100);
      addToast("success", `Exported ${data.item_count} items as CSV`);
    } catch (error) {
      addToast("error", error instanceof ApiError ? error.message : "Export failed");
    } finally {
      setExporting(false);
      setProgress(0);
    }
  };

  const exportAsMarkdown = async () => {
    setExporting(true);
    setProgress(30);
    try {
      const data = await get<ExportData>(API_ENDPOINTS.itemsExport);
      setProgress(70);

      const lines: string[] = [];
      lines.push("# Cogni Knowledge Base Export");
      lines.push(`> Exported: ${new Date().toLocaleString()}`);
      lines.push(`> Items: ${data.item_count}`);
      lines.push("");
      lines.push("---");
      lines.push("");

      data.items.forEach((item, idx) => {
        lines.push(`## ${idx + 1}. ${item.title}`);
        lines.push("");
        lines.push(`- **Type**: ${item.content_type}`);
        lines.push(`- **ID**: \`${item.id}\``);
        if (item.source_path) {
          lines.push(`- **Source**: ${item.source_path}`);
        }
        const tags = (item.metadata?.tags as string[]) || [];
        if (tags.length > 0) {
          lines.push(`- **Tags**: ${tags.map((t) => `\`${t}\``).join(", ")}`);
        }
        if (item.created_at) {
          lines.push(`- **Created**: ${new Date(item.created_at).toLocaleString()}`);
        }
        lines.push("");

        if (item.extracted_text) {
          const preview = item.extracted_text.length > 500
            ? item.extracted_text.substring(0, 500) + "..."
            : item.extracted_text;
          lines.push("```");
          lines.push(preview);
          lines.push("```");
          lines.push("");
        }

        lines.push("---");
        lines.push("");
      });

      const md = lines.join("\n");
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      downloadFile(md, `cogni-export-${timestamp}.md`, "text/markdown");
      setProgress(100);
      addToast("success", `Exported ${data.item_count} items as Markdown`);
    } catch (error) {
      addToast("error", error instanceof ApiError ? error.message : "Export failed");
    } finally {
      setExporting(false);
      setProgress(0);
    }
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
            background: "linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(16, 185, 129, 0.2))",
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--cogni-synapse-cyan)"
            strokeWidth="2"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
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
            Export Data
          </h3>
          <p className="text-sm" style={{ color: "var(--cogni-text-secondary)" }}>
            Download your knowledge base in various formats
          </p>
        </div>
      </div>

      {exporting && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span
              className="text-xs"
              style={{
                color: "var(--cogni-text-secondary)",
                fontFamily: "var(--font-mono)",
              }}
            >
              Exporting...
            </span>
            <span
              className="text-xs"
              style={{
                color: "var(--cogni-synapse-cyan)",
                fontFamily: "var(--font-mono)",
              }}
            >
              {progress}%
            </span>
          </div>
          <div
            className="h-1.5 rounded-full overflow-hidden"
            style={{ background: "var(--cogni-bg-elevated)" }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progress}%`,
                background: "linear-gradient(90deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))",
              }}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          onClick={exportAsJSON}
          disabled={exporting}
          className="px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium"
          style={{
            background: "var(--cogni-bg-elevated)",
            color: "var(--cogni-text-primary)",
            fontFamily: "var(--font-display)",
            border: "1px solid var(--cogni-border)",
            opacity: exporting ? 0.5 : 1,
          }}
        >
          <span className="flex items-center justify-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            Export JSON
          </span>
        </button>

        <button
          onClick={exportAsCSV}
          disabled={exporting}
          className="px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium"
          style={{
            background: "var(--cogni-bg-elevated)",
            color: "var(--cogni-text-primary)",
            fontFamily: "var(--font-display)",
            border: "1px solid var(--cogni-border)",
            opacity: exporting ? 0.5 : 1,
          }}
        >
          <span className="flex items-center justify-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="3" y1="9" x2="21" y2="9" />
              <line x1="3" y1="15" x2="21" y2="15" />
              <line x1="9" y1="3" x2="9" y2="21" />
            </svg>
            Export CSV
          </span>
        </button>

        <button
          onClick={exportAsMarkdown}
          disabled={exporting}
          className="px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium"
          style={{
            background: "var(--cogni-bg-elevated)",
            color: "var(--cogni-text-primary)",
            fontFamily: "var(--font-display)",
            border: "1px solid var(--cogni-border)",
            opacity: exporting ? 0.5 : 1,
          }}
        >
          <span className="flex items-center justify-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            Export Markdown
          </span>
        </button>
      </div>
    </div>
  );
}
