import { useState, useRef, useEffect } from "react";
import { useAppStore } from "../../stores/appStore";
import { invoke } from "@tauri-apps/api/core";

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: any[];
}

interface ChatResponse {
  response: string;
  sources?: any[];
}

export function ChatPanel() {
  const { chatVisible, toggleChat } = useAppStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = { role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      // Call the Python sidecar chat API through Tauri
      const response = await fetch("http://127.0.0.1:8000/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: input,
          use_rag: true,
          n_results: 3,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: ChatResponse = await response.json();
      
      const assistantMessage: Message = {
        role: "assistant",
        content: data.response,
        sources: data.sources,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Chat error:", error);
      // Fallback to mock response if backend is not available
      const assistantMessage: Message = {
        role: "assistant",
        content: `I received your message: "${input}"\n\nNote: The AI backend is not connected. Start the Python sidecar to enable RAG-powered responses.`,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } finally {
      setLoading(false);
    }
  };

  if (!chatVisible) {
    return (
      <button
        onClick={toggleChat}
        className="fixed bottom-6 right-6 p-4 rounded-2xl shadow-lg transition-all duration-300 hover:scale-110"
        style={{
          background: 'linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))',
          boxShadow: '0 0 30px rgba(0, 212, 255, 0.3)',
        }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </button>
    );
  }

  return (
    <aside 
      className="w-[380px] flex flex-col"
      style={{ 
        background: 'var(--cogni-bg-surface)',
        borderLeft: '1px solid var(--cogni-border)',
      }}
    >
      {/* Header */}
      <div 
        className="flex items-center justify-between p-4"
        style={{ borderBottom: '1px solid var(--cogni-border)' }}
      >
        <div className="flex items-center gap-3">
          <div 
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(168, 85, 247, 0.2))',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--cogni-synapse-cyan)" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
          </div>
          <h2 
            className="font-semibold"
            style={{ 
              color: 'var(--cogni-text-primary)',
              fontFamily: 'var(--font-display)',
            }}
          >
            AI Assistant
          </h2>
        </div>
        <button
          onClick={toggleChat}
          className="p-2 rounded-lg transition-colors"
          style={{ color: 'var(--cogni-text-secondary)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--cogni-bg-hover)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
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
                background: 'linear-gradient(135deg, rgba(0, 212, 255, 0.1), rgba(168, 85, 247, 0.1))',
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--cogni-synapse-cyan)" strokeWidth="1.5">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <p style={{ color: 'var(--cogni-text-secondary)', fontFamily: 'var(--font-display)' }}>
              Ask me anything about
            </p>
            <p style={{ color: 'var(--cogni-text-secondary)', fontFamily: 'var(--font-display)' }}>
              your knowledge base
            </p>
          </div>
        )}
        
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-fadeIn`}
          >
            <div
              className="max-w-[85%] p-3 rounded-2xl"
              style={{
                background: msg.role === "user"
                  ? 'linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(168, 85, 247, 0.2))'
                  : 'var(--cogni-bg-elevated)',
                color: 'var(--cogni-text-primary)',
                fontFamily: 'var(--font-display)',
                borderTopRightRadius: msg.role === "user" ? '4px' : '16px',
                borderTopLeftRadius: msg.role === "user" ? '16px' : '4px',
              }}
            >
              <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-2 pt-2" style={{ borderTop: '1px solid var(--cogni-border)' }}>
                  <p className="text-xs mb-1" style={{ color: 'var(--cogni-text-muted)' }}>Sources:</p>
                  {msg.sources.map((src, i) => (
                    <p key={i} className="text-xs" style={{ color: 'var(--cogni-synapse-cyan)' }}>
                      • {src.title || "Unknown"}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        
        {loading && (
          <div className="flex justify-start animate-fadeIn">
            <div 
              className="p-3 rounded-2xl thinking-gradient"
              style={{ borderTopLeftRadius: '4px' }}
            >
              <div className="flex items-center gap-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 rounded-full animate-pulse-synapse" style={{ background: 'var(--cogni-synapse-cyan)' }} />
                  <div className="w-2 h-2 rounded-full animate-pulse-synapse" style={{ background: 'var(--cogni-synapse-cyan)', animationDelay: '0.2s' }} />
                  <div className="w-2 h-2 rounded-full animate-pulse-synapse" style={{ background: 'var(--cogni-synapse-cyan)', animationDelay: '0.4s' }} />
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
        style={{ borderTop: '1px solid var(--cogni-border)' }}
      >
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSend()}
            placeholder="Ask a question..."
            className="flex-1 px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2"
            style={{
              background: 'var(--cogni-bg-elevated)',
              color: 'var(--cogni-text-primary)',
              fontFamily: 'var(--font-display)',
              border: '1px solid var(--cogni-border)',
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = 'var(--cogni-synapse-cyan)';
              e.currentTarget.style.boxShadow = '0 0 20px rgba(0, 212, 255, 0.1)';
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = 'var(--cogni-border)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="px-4 py-3 rounded-xl transition-all duration-200"
            style={{
              background: input.trim() 
                ? 'linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))'
                : 'var(--cogni-bg-elevated)',
              color: input.trim() ? 'white' : 'var(--cogni-text-muted)',
              opacity: loading ? 0.5 : 1,
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
