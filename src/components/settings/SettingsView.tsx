import { useState, useEffect } from "react";
import { API_ENDPOINTS } from "../../config/api";
import { get, post, ApiError } from "../../utils/apiClient";
import { useToast } from "../ui/Toast";
import { ExportData } from "./ExportData";
import { ImportData } from "./ImportData";

interface Settings {
  llm_provider: string;
  llm_model: string;
  api_key: string;
  theme: string;
  language: string;
  embedding_provider: string;
  embedding_model: string;
  chunk_size: number;
  chunk_overlap: number;
  max_entities_per_doc: number;
  max_relations_per_doc: number;
}

export function SettingsView() {
  const [settings, setSettings] = useState<Settings>({
    llm_provider: "deepseek",
    llm_model: "deepseek-chat",
    api_key: "",
    theme: "dark",
    language: "en",
    embedding_provider: "local",
    embedding_model: "all-MiniLM-L6-v2",
    chunk_size: 1000,
    chunk_overlap: 200,
    max_entities_per_doc: 20,
    max_relations_per_doc: 30,
  });
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const { addToast } = useToast();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await get<Settings>(API_ENDPOINTS.settings);
      setSettings(data);
    } catch (error) {
      console.log("Using default settings");
    }
  };

  const handleSave = async () => {
    try {
      await post(API_ENDPOINTS.settings, settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      addToast("success", "Settings saved successfully");
    } catch (error) {
      console.error("Failed to save settings:", error);
      if (error instanceof ApiError) {
        addToast("error", `Failed to save settings: ${error.message}`);
      } else {
        addToast("error", "Failed to save settings");
      }
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const data = await get<{ configured: boolean }>(API_ENDPOINTS.chatHealth);
      if (data.configured) {
        setTestResult("success");
      } else {
        setTestResult("not_configured");
      }
    } catch (error) {
      setTestResult("error");
    } finally {
      setTesting(false);
    }
  };

  const handleChange = <K extends keyof Settings>(field: K, value: Settings[K]) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="mb-8">
        <h2
          className="text-3xl font-bold gradient-text mb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Settings
        </h2>
        <p style={{ color: "var(--cogni-text-secondary)" }}>
          Configure your Cogni experience.
        </p>
      </div>

      {/* LLM Configuration */}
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
              background:
                "linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(168, 85, 247, 0.2))",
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
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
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
              LLM Configuration
            </h3>
            <p
              className="text-sm"
              style={{ color: "var(--cogni-text-secondary)" }}
            >
              Configure your AI model provider
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label
              className="block text-sm mb-2"
              style={{
                color: "var(--cogni-text-secondary)",
                fontFamily: "var(--font-display)",
              }}
            >
              Provider
            </label>
            <select
              value={settings.llm_provider}
              onChange={(e) => handleChange("llm_provider", e.target.value)}
              className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2"
              style={{
                background: "var(--cogni-bg-elevated)",
                color: "var(--cogni-text-primary)",
                fontFamily: "var(--font-display)",
                border: "1px solid var(--cogni-border)",
              }}
            >
              <option value="deepseek">DeepSeek</option>
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic (Claude)</option>
            </select>
          </div>

          <div>
            <label
              className="block text-sm mb-2"
              style={{
                color: "var(--cogni-text-secondary)",
                fontFamily: "var(--font-display)",
              }}
            >
              Model
            </label>
            <input
              type="text"
              value={settings.llm_model}
              onChange={(e) => handleChange("llm_model", e.target.value)}
              placeholder="e.g., deepseek-chat, gpt-4, claude-3"
              className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2"
              style={{
                background: "var(--cogni-bg-elevated)",
                color: "var(--cogni-text-primary)",
                fontFamily: "var(--font-display)",
                border: "1px solid var(--cogni-border)",
              }}
            />
          </div>

          <div>
            <label
              className="block text-sm mb-2"
              style={{
                color: "var(--cogni-text-secondary)",
                fontFamily: "var(--font-display)",
              }}
            >
              API Key
            </label>
            <input
              type="password"
              value={settings.api_key}
              onChange={(e) => handleChange("api_key", e.target.value)}
              placeholder="Enter your API key"
              className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2"
              style={{
                background: "var(--cogni-bg-elevated)",
                color: "var(--cogni-text-primary)",
                fontFamily: "var(--font-display)",
                border: "1px solid var(--cogni-border)",
              }}
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleSave}
              className="px-6 py-3 rounded-xl transition-all duration-200"
              style={{
                background: saved
                  ? "var(--cogni-synapse-green)"
                  : "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))",
                color: "white",
                fontFamily: "var(--font-display)",
              }}
            >
              {saved ? "✓ Saved" : "Save Settings"}
            </button>
            <button
              onClick={handleTestConnection}
              disabled={testing}
              className="px-6 py-3 rounded-xl transition-all duration-200"
              style={{
                background: "var(--cogni-bg-elevated)",
                color: "var(--cogni-text-primary)",
                fontFamily: "var(--font-display)",
                border: "1px solid var(--cogni-border)",
                opacity: testing ? 0.5 : 1,
              }}
            >
              {testing ? "Testing..." : "Test Connection"}
            </button>
          </div>

          {testResult && (
            <div
              className="p-3 rounded-lg text-sm"
              style={{
                background:
                  testResult === "success"
                    ? "rgba(16, 185, 129, 0.1)"
                    : "rgba(236, 72, 153, 0.1)",
                color:
                  testResult === "success"
                    ? "var(--cogni-synapse-green)"
                    : "var(--cogni-synapse-pink)",
                fontFamily: "var(--font-mono)",
              }}
            >
              {testResult === "success"
                ? "✓ Connection successful!"
                : testResult === "not_configured"
                ? "⚠ API key not configured"
                : "✗ Connection failed"}
            </div>
          )}
        </div>
      </div>

      {/* Embedding Configuration */}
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
              background: "rgba(16, 185, 129, 0.2)",
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--cogni-synapse-green)"
              strokeWidth="2"
            >
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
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
              Embedding Configuration
            </h3>
            <p
              className="text-sm"
              style={{ color: "var(--cogni-text-secondary)" }}
            >
              Configure text embedding for RAG
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label
              className="block text-sm mb-2"
              style={{
                color: "var(--cogni-text-secondary)",
                fontFamily: "var(--font-display)",
              }}
            >
              Embedding Provider
            </label>
            <select
              value={settings.embedding_provider}
              onChange={(e) => handleChange("embedding_provider", e.target.value)}
              className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2"
              style={{
                background: "var(--cogni-bg-elevated)",
                color: "var(--cogni-text-primary)",
                fontFamily: "var(--font-display)",
                border: "1px solid var(--cogni-border)",
              }}
            >
              <option value="local">Local (Sentence Transformers)</option>
              <option value="openai">OpenAI</option>
            </select>
          </div>

          <div>
            <label
              className="block text-sm mb-2"
              style={{
                color: "var(--cogni-text-secondary)",
                fontFamily: "var(--font-display)",
              }}
            >
              Embedding Model
            </label>
            <input
              type="text"
              value={settings.embedding_model}
              onChange={(e) => handleChange("embedding_model", e.target.value)}
              placeholder="e.g., all-MiniLM-L6-v2, text-embedding-3-small"
              className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2"
              style={{
                background: "var(--cogni-bg-elevated)",
                color: "var(--cogni-text-primary)",
                fontFamily: "var(--font-display)",
                border: "1px solid var(--cogni-border)",
              }}
            />
          </div>
        </div>
      </div>

      {/* RAG Configuration */}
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
              background: "rgba(236, 72, 153, 0.2)",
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
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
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
              RAG Configuration
            </h3>
            <p
              className="text-sm"
              style={{ color: "var(--cogni-text-secondary)" }}
            >
              Configure retrieval augmented generation
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                className="block text-sm mb-2"
                style={{
                  color: "var(--cogni-text-secondary)",
                  fontFamily: "var(--font-display)",
                }}
              >
                Chunk Size
              </label>
              <input
                type="number"
                value={settings.chunk_size}
                onChange={(e) => handleChange("chunk_size", parseInt(e.target.value) || 1000)}
                className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2"
                style={{
                  background: "var(--cogni-bg-elevated)",
                  color: "var(--cogni-text-primary)",
                  fontFamily: "var(--font-display)",
                  border: "1px solid var(--cogni-border)",
                }}
              />
            </div>
            <div>
              <label
                className="block text-sm mb-2"
                style={{
                  color: "var(--cogni-text-secondary)",
                  fontFamily: "var(--font-display)",
                }}
              >
                Chunk Overlap
              </label>
              <input
                type="number"
                value={settings.chunk_overlap}
                onChange={(e) => handleChange("chunk_overlap", parseInt(e.target.value) || 200)}
                className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2"
                style={{
                  background: "var(--cogni-bg-elevated)",
                  color: "var(--cogni-text-primary)",
                  fontFamily: "var(--font-display)",
                  border: "1px solid var(--cogni-border)",
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                className="block text-sm mb-2"
                style={{
                  color: "var(--cogni-text-secondary)",
                  fontFamily: "var(--font-display)",
                }}
              >
                Max Entities per Document
              </label>
              <input
                type="number"
                value={settings.max_entities_per_doc}
                onChange={(e) => handleChange("max_entities_per_doc", parseInt(e.target.value) || 20)}
                className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2"
                style={{
                  background: "var(--cogni-bg-elevated)",
                  color: "var(--cogni-text-primary)",
                  fontFamily: "var(--font-display)",
                  border: "1px solid var(--cogni-border)",
                }}
              />
            </div>
            <div>
              <label
                className="block text-sm mb-2"
                style={{
                  color: "var(--cogni-text-secondary)",
                  fontFamily: "var(--font-display)",
                }}
              >
                Max Relations per Document
              </label>
              <input
                type="number"
                value={settings.max_relations_per_doc}
                onChange={(e) => handleChange("max_relations_per_doc", parseInt(e.target.value) || 30)}
                className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2"
                style={{
                  background: "var(--cogni-bg-elevated)",
                  color: "var(--cogni-text-primary)",
                  fontFamily: "var(--font-display)",
                  border: "1px solid var(--cogni-border)",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Appearance */}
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
              background: "rgba(168, 85, 247, 0.2)",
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
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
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
              Appearance
            </h3>
            <p
              className="text-sm"
              style={{ color: "var(--cogni-text-secondary)" }}
            >
              Customize the look and feel
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label
              className="block text-sm mb-2"
              style={{
                color: "var(--cogni-text-secondary)",
                fontFamily: "var(--font-display)",
              }}
            >
              Theme
            </label>
            <div className="flex gap-3">
              <button
                onClick={() => handleChange("theme", "dark")}
                className="px-4 py-2 rounded-lg transition-all"
                style={{
                  background:
                    settings.theme === "dark"
                      ? "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))"
                      : "var(--cogni-bg-elevated)",
                  color:
                    settings.theme === "dark"
                      ? "white"
                      : "var(--cogni-text-secondary)",
                  fontFamily: "var(--font-display)",
                }}
              >
                Dark
              </button>
              <button
                onClick={() => handleChange("theme", "light")}
                className="px-4 py-2 rounded-lg transition-all"
                style={{
                  background:
                    settings.theme === "light"
                      ? "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))"
                      : "var(--cogni-bg-elevated)",
                  color:
                    settings.theme === "light"
                      ? "white"
                      : "var(--cogni-text-secondary)",
                  fontFamily: "var(--font-display)",
                }}
              >
                Light
              </button>
              <button
                onClick={() => handleChange("theme", "system")}
                className="px-4 py-2 rounded-lg transition-all"
                style={{
                  background:
                    settings.theme === "system"
                      ? "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))"
                      : "var(--cogni-bg-elevated)",
                  color:
                    settings.theme === "system"
                      ? "white"
                      : "var(--cogni-text-secondary)",
                  fontFamily: "var(--font-display)",
                }}
              >
                System
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Data Management */}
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
              background: "linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(168, 85, 247, 0.2))",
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
              Data Management
            </h3>
            <p
              className="text-sm"
              style={{ color: "var(--cogni-text-secondary)" }}
            >
              Import and export your knowledge base
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <ExportData />
          <ImportData />
        </div>
      </div>

      {/* Keyboard Shortcuts */}
      <div
        className="p-6 rounded-xl"
        style={{
          background: "var(--cogni-bg-surface)",
          border: "1px solid var(--cogni-border)",
        }}
      >
        <div className="flex items-center gap-3 mb-4">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center"
            style={{
              background: "rgba(16, 185, 129, 0.2)",
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--cogni-synapse-green)"
              strokeWidth="2"
            >
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="M6 8h.001" />
              <path d="M10 8h.001" />
              <path d="M14 8h.001" />
              <path d="M18 8h.001" />
              <path d="M8 12h.001" />
              <path d="M12 12h.001" />
              <path d="M16 12h.001" />
              <path d="M7 16h10" />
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
              Keyboard Shortcuts
            </h3>
            <p
              className="text-sm"
              style={{ color: "var(--cogni-text-secondary)" }}
            >
              Quick actions at your fingertips
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span style={{ color: "var(--cogni-text-secondary)", fontFamily: "var(--font-display)" }}>
              Toggle Chat
            </span>
            <kbd className="px-2 py-1 rounded" style={{ background: "var(--cogni-bg-elevated)", fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--cogni-text-muted)" }}>
              Ctrl + /
            </kbd>
          </div>
          <div className="flex items-center justify-between">
            <span style={{ color: "var(--cogni-text-secondary)", fontFamily: "var(--font-display)" }}>
              Search
            </span>
            <kbd className="px-2 py-1 rounded" style={{ background: "var(--cogni-bg-elevated)", fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--cogni-text-muted)" }}>
              Ctrl + K
            </kbd>
          </div>
          <div className="flex items-center justify-between">
            <span style={{ color: "var(--cogni-text-secondary)", fontFamily: "var(--font-display)" }}>
              New Item
            </span>
            <kbd className="px-2 py-1 rounded" style={{ background: "var(--cogni-bg-elevated)", fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--cogni-text-muted)" }}>
              Ctrl + N
            </kbd>
          </div>
        </div>
      </div>
    </div>
  );
}
