import { useState, useRef, useEffect } from "react";
import { useAppStore } from "../../stores/appStore";
import { API_ENDPOINTS } from "../../config/api";
import { streamRequest, ApiError } from "../../utils/apiClient";
import { useToast } from "../ui/Toast";

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: Array<{ metadata?: { title?: string } }>;
  timestamp: Date;
}

export function ChatPanel() {
  const { chatVisible, toggleChat } = useAppStore();
  const { addToast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (chatVisible) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [chatVisible]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      role: "user",
      content: input,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);
    setStreaming(true);

    // Add placeholder for streaming response
    const assistantIndex = messages.length + 1;
    setMessages((prev) => [
      ...prev,
      { role: "assistant", content: "", timestamp: new Date() },
    ]);

    try {
      await streamRequest(
        API_ENDPOINTS.chatStream,
        {
          message: userMessage.content,
          use_rag: true,
          n_results: 3,
        },
        (chunk) => {
          try {
            const data = JSON.parse(chunk);
            
            if (data.type === "content") {
              setMessages((prev) =>
                prev.map((msg, idx) =>
                  idx === assistantIndex
                    ? { ...msg, content: msg.content + data.data }
                    : msg
                )
              );
            } else if (data.type === "sources") {
              setMessages((prev) =>
                prev.map((msg, idx) =>
                  idx === assistantIndex
                    ? { ...msg, sources: data.data }
                    : msg
                )
              );
            }
          } catch (e) {
            // Skip invalid JSON
          }
        },
        (error) => {
          console.error("Chat error:", error);
          setMessages((prev) =>
            prev.map((msg, idx) =>
              idx === assistantIndex
                ? {
                    ...msg,
                    content: `I received your message.\n\nNote: The AI backend may not be connected. Please check if the Python sidecar is running.`,
                  }
                : msg
            )
          );
        }
      );
    } catch (error) {
      console.error("Chat error:", error);
      setMessages((prev) =>
        prev.map((msg, idx) =>
          idx === assistantIndex
            ? {
                ...msg,
                content: `I received your message.\n\nNote: The AI backend may not be connected. Please check if the Python sidecar is running.`,
              }
            : msg
        )
      );
      if (error instanceof ApiError) {
        addToast("error", `Chat error: ${error.message}`);
      } else {
        addToast("error", "Failed to connect to AI backend. Please check if the Python sidecar is running.");
      }
    } finally {
      setLoading(false);
      setStreaming(false);
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (!chatVisible) {
    return (
        <button
          onClick={toggleChat}
          className="fixed bottom-6 right-6 p-4 rounded-2xl shadow-lg transition-all duration-300 hover:scale-110 hover:rotate-6 z-50 group"
          style={{
            background: "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))",
            boxShadow: "0 0 30px rgba(0, 212, 255, 0.3)",
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <span className="absolute -top-1 -right-1 text-[10px] px-1.5 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: "var(--cogni-bg-surface)", color: "var(--cogni-synapse-cyan)", fontFamily: "var(--font-mono)", border: "1px solid var(--cogni-border)" }}>
            Ctrl+/
          </span>
        </button>
    );
  }

  return (
    <aside
      className="w-[380px] flex flex-col"
      style={{
        background: "var(--cogni-bg-surface)",
        borderLeft: "1px solid var(--cogni-border)",
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between p-4"
        style={{ borderBottom: "1px solid var(--cogni-border)" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(168, 85, 247, 0.2))",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--cogni-synapse-cyan)" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
          </div>
          <div>
            <h2
              className="font-semibold"
              style={{
                color: "var(--cogni-text-primary)",
                fontFamily: "var(--font-display)",
              }}
            >
              AI Assistant
            </h2>
            <div className="flex items-center gap-2">
              {streaming && (
                <div className="flex space-x-0.5">
                  <div className="w-1.5 h-1.5 rounded-full animate-synapseFlash" style={{ background: "var(--cogni-synapse-green)" }} />
                  <div className="w-1.5 h-1.5 rounded-full animate-synapseFlash" style={{ background: "var(--cogni-synapse-green)", animationDelay: "0.2s" }} />
                  <div className="w-1.5 h-1.5 rounded-full animate-synapseFlash" style={{ background: "var(--cogni-synapse-green)", animationDelay: "0.4s" }} />
                </div>
              )}
              <p
                className="text-xs"
                style={{
                  color: streaming ? "var(--cogni-synapse-green)" : "var(--cogni-text-muted)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                {streaming ? "Thinking..." : "Ready"}
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={toggleChat}
          className="p-2 rounded-lg transition-colors"
          style={{ color: "var(--cogni-text-secondary)" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--cogni-bg-hover)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center mt-12">
            <div
              className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center"
              style={{
                background: "linear-gradient(135deg, rgba(0, 212, 255, 0.1), rgba(168, 85, 247, 0.1))",
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--cogni-synapse-cyan)" strokeWidth="1.5">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <p
              className="text-lg mb-2"
              style={{
                color: "var(--cogni-text-primary)",
                fontFamily: "var(--font-display)",
                fontWeight: 500,
              }}
            >
              How can I help you?
            </p>
            <p
              className="text-sm"
              style={{ color: "var(--cogni-text-secondary)" }}
            >
              Ask me anything about your knowledge base
            </p>
            <div className="mt-6 space-y-2">
              {["Summarize my recent notes", "What are the key concepts?", "Find connections between topics"].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => {
                    setInput(suggestion);
                    inputRef.current?.focus();
                  }}
                  className="w-full px-4 py-2 rounded-xl text-sm text-left transition-all"
                  style={{
                    background: "var(--cogni-bg-elevated)",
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
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-fadeIn`}
          >
            <div
              className="max-w-[85%]"
              style={{
                background:
                  msg.role === "user"
                    ? "linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(168, 85, 247, 0.2))"
                    : "var(--cogni-bg-elevated)",
                color: "var(--cogni-text-primary)",
                fontFamily: "var(--font-display)",
                borderTopRightRadius: msg.role === "user" ? "4px" : "16px",
                borderTopLeftRadius: msg.role === "user" ? "16px" : "4px",
                borderBottomLeftRadius: "16px",
                borderBottomRightRadius: "16px",
                padding: "12px 16px",
              }}
            >
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {msg.content}
                {streaming && idx === messages.length - 1 && msg.role === "assistant" && (
                  <span className="inline-block w-2 h-4 ml-1 animate-pulse" style={{ background: "var(--cogni-synapse-cyan)" }} />
                )}
              </p>
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-3" style={{ borderTop: "1px solid var(--cogni-border)" }}>
                  <p className="text-xs mb-2" style={{ color: "var(--cogni-text-muted)" }}>
                    Sources:
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {msg.sources.slice(0, 3).map((src: any, i: number) => (
                      <span
                        key={i}
                        className="text-xs px-2 py-1 rounded-lg"
                        style={{
                          background: "rgba(0, 212, 255, 0.1)",
                          color: "var(--cogni-synapse-cyan)",
                          fontFamily: "var(--font-mono)",
                        }}
                      >
                        {src.metadata?.title || `Source ${i + 1}`}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <p
                className="text-xs mt-2"
                style={{
                  color: "var(--cogni-text-muted)",
                  fontFamily: "var(--font-mono)",
                  textAlign: msg.role === "user" ? "right" : "left",
                }}
              >
                {formatTime(msg.timestamp)}
              </p>
            </div>
          </div>
        ))}

        {loading && !streaming && (
          <div className="flex justify-start animate-fadeIn">
            <div
              className="p-4 rounded-2xl thinking-gradient"
              style={{ borderTopLeftRadius: "4px" }}
            >
              <div className="flex items-center gap-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 rounded-full animate-pulse-synapse" style={{ background: "var(--cogni-synapse-cyan)" }} />
                  <div className="w-2 h-2 rounded-full animate-pulse-synapse" style={{ background: "var(--cogni-synapse-cyan)", animationDelay: "0.2s" }} />
                  <div className="w-2 h-2 rounded-full animate-pulse-synapse" style={{ background: "var(--cogni-synapse-cyan)", animationDelay: "0.4s" }} />
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div
        className="p-4"
        style={{ borderTop: "1px solid var(--cogni-border)" }}
      >
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
            placeholder="Ask a question..."
            disabled={loading}
            className="flex-1 px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 disabled:opacity-50"
            style={{
              background: "var(--cogni-bg-elevated)",
              color: "var(--cogni-text-primary)",
              fontFamily: "var(--font-display)",
              border: "1px solid var(--cogni-border)",
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = "var(--cogni-synapse-cyan)";
              e.currentTarget.style.boxShadow = "0 0 20px rgba(0, 212, 255, 0.1)";
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = "var(--cogni-border)";
              e.currentTarget.style.boxShadow = "none";
            }}
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="px-4 py-3 rounded-xl transition-all duration-200 disabled:opacity-50"
            style={{
              background: input.trim()
                ? "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))"
                : "var(--cogni-bg-elevated)",
              color: input.trim() ? "white" : "var(--cogni-text-muted)",
            }}
          >
            {loading ? (
              <div className="spinner" style={{ width: "18px", height: "18px" }} />
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            )}
          </button>
        </div>
        <div className="flex items-center justify-center gap-3 mt-2">
          <span
            className="text-xs"
            style={{
              color: "var(--cogni-text-muted)",
              fontFamily: "var(--font-mono)",
            }}
          >
            <kbd className="px-1 py-0.5 rounded mx-0.5" style={{ background: "var(--cogni-bg-elevated)", color: "var(--cogni-synapse-cyan)" }}>Enter</kbd> to send
          </span>
          <span
            className="text-xs"
            style={{
              color: "var(--cogni-text-muted)",
              fontFamily: "var(--font-mono)",
            }}
          >
            <kbd className="px-1 py-0.5 rounded mx-0.5" style={{ background: "var(--cogni-bg-elevated)", color: "var(--cogni-synapse-cyan)" }}>Ctrl+/</kbd> to toggle
          </span>
        </div>
      </div>
    </aside>
  );
}
