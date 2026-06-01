import { useState, useRef } from "react";
import { API_ENDPOINTS } from "../../config/api";
import { post, ApiError } from "../../utils/apiClient";
import { useToast } from "../ui/Toast";

interface ImportResult {
  status: string;
  imported_count: number;
  skipped_count: number;
  error_count: number;
  errors?: Array<{ index: number; title: string; error: string }>;
}

export function ImportData() {
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addToast } = useToast();

  const validateAndImport = async (file: File) => {
    if (!file.name.endsWith(".json")) {
      addToast("error", "Please select a JSON file exported from Cogni");
      return;
    }

    setImporting(true);
    setProgress(20);
    setResult(null);

    try {
      const text = await file.text();
      setProgress(40);

      let data: { items?: unknown[]; version?: string };
      try {
        data = JSON.parse(text);
      } catch {
        addToast("error", "Invalid JSON file. Please check the file format.");
        setImporting(false);
        setProgress(0);
        return;
      }

      if (!data.items || !Array.isArray(data.items)) {
        addToast("error", "Invalid export format. The file must contain an 'items' array.");
        setImporting(false);
        setProgress(0);
        return;
      }

      setProgress(60);

      const response = await post<ImportResult>(API_ENDPOINTS.itemsImport, {
        items: data.items,
        conflict_strategy: "skip",
      });

      setProgress(100);
      setResult(response);

      if (response.imported_count > 0) {
        addToast("success", `Imported ${response.imported_count} items successfully`);
      }
      if (response.skipped_count > 0) {
        addToast("info", `${response.skipped_count} items skipped (already exist)`);
      }
      if (response.error_count > 0) {
        addToast("warning", `${response.error_count} items failed to import`);
      }
    } catch (error) {
      addToast("error", error instanceof ApiError ? error.message : "Import failed");
    } finally {
      setImporting(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndImport(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndImport(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleReset = () => {
    setResult(null);
    setProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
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
            background: "linear-gradient(135deg, rgba(168, 85, 247, 0.2), rgba(236, 72, 153, 0.2))",
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--cogni-synapse-purple)"
            strokeWidth="2"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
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
            Import Data
          </h3>
          <p className="text-sm" style={{ color: "var(--cogni-text-secondary)" }}>
            Restore your knowledge base from a JSON export
          </p>
        </div>
      </div>

      {importing && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span
              className="text-xs"
              style={{
                color: "var(--cogni-text-secondary)",
                fontFamily: "var(--font-mono)",
              }}
            >
              Importing...
            </span>
            <span
              className="text-xs"
              style={{
                color: "var(--cogni-synapse-purple)",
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
                background: "linear-gradient(90deg, var(--cogni-synapse-purple), var(--cogni-synapse-pink))",
              }}
            />
          </div>
        </div>
      )}

      {result ? (
        <div className="space-y-3">
          <div
            className="p-4 rounded-xl space-y-2"
            style={{ background: "var(--cogni-bg-elevated)" }}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm" style={{ color: "var(--cogni-text-secondary)", fontFamily: "var(--font-display)" }}>
                Imported
              </span>
              <span className="text-sm font-medium" style={{ color: "var(--cogni-synapse-green)", fontFamily: "var(--font-mono)" }}>
                {result.imported_count}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm" style={{ color: "var(--cogni-text-secondary)", fontFamily: "var(--font-display)" }}>
                Skipped
              </span>
              <span className="text-sm font-medium" style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}>
                {result.skipped_count}
              </span>
            </div>
            {result.error_count > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-sm" style={{ color: "var(--cogni-text-secondary)", fontFamily: "var(--font-display)" }}>
                  Errors
                </span>
                <span className="text-sm font-medium" style={{ color: "var(--cogni-synapse-pink)", fontFamily: "var(--font-mono)" }}>
                  {result.error_count}
                </span>
              </div>
            )}
          </div>

          {result.errors && result.errors.length > 0 && (
            <div
              className="p-3 rounded-xl text-xs space-y-1"
              style={{
                background: "rgba(236, 72, 153, 0.1)",
                border: "1px solid rgba(236, 72, 153, 0.2)",
              }}
            >
              <p style={{ color: "var(--cogni-synapse-pink)", fontFamily: "var(--font-display)" }}>
                Import Errors:
              </p>
              {result.errors.map((err, idx) => (
                <p key={idx} style={{ color: "var(--cogni-text-secondary)", fontFamily: "var(--font-mono)" }}>
                  [{err.index}] {err.title}: {err.error}
                </p>
              ))}
            </div>
          )}

          <button
            onClick={handleReset}
            className="w-full px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
            style={{
              background: "var(--cogni-bg-elevated)",
              color: "var(--cogni-text-primary)",
              fontFamily: "var(--font-display)",
              border: "1px solid var(--cogni-border)",
            }}
          >
            Import Another File
          </button>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className="p-8 rounded-xl text-center transition-all duration-200"
          style={{
            background: "var(--cogni-bg-elevated)",
            border: "2px dashed var(--cogni-border)",
          }}
        >
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3"
            style={{
              background: "linear-gradient(135deg, rgba(168, 85, 247, 0.15), rgba(236, 72, 153, 0.15))",
            }}
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--cogni-synapse-purple)"
              strokeWidth="1.5"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="12" y1="18" x2="12" y2="12" />
              <line x1="9" y1="15" x2="15" y2="15" />
            </svg>
          </div>
          <p
            className="text-sm mb-1"
            style={{
              color: "var(--cogni-text-primary)",
              fontFamily: "var(--font-display)",
            }}
          >
            Drop a JSON export file here
          </p>
          <p
            className="text-xs mb-4"
            style={{ color: "var(--cogni-text-muted)" }}
          >
            or click to browse
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileSelect}
            className="hidden"
            id="import-file-input"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 rounded-xl text-sm font-medium transition-all"
            style={{
              background: "linear-gradient(135deg, var(--cogni-synapse-purple), var(--cogni-synapse-pink))",
              color: "white",
              fontFamily: "var(--font-display)",
            }}
          >
            Browse Files
          </button>
        </div>
      )}
    </div>
  );
}
