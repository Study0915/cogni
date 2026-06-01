interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
  variant?: "fullscreen" | "inline";
}

export function LoadingOverlay({
  isVisible,
  message = "Loading...",
  variant = "inline",
}: LoadingOverlayProps) {
  if (!isVisible) return null;

  if (variant === "fullscreen") {
    return (
      <div
        className="fixed inset-0 z-50 flex flex-col items-center justify-center"
        style={{
          background: "rgba(10, 10, 15, 0.8)",
          backdropFilter: "blur(8px)",
        }}
      >
        {/* Neural pulse rings */}
        <div className="relative mb-8">
          <div
            className="absolute inset-0 rounded-full animate-neuralRipple"
            style={{
              border: "2px solid var(--cogni-synapse-cyan)",
            }}
          />
          <div
            className="absolute inset-0 rounded-full animate-neuralRipple"
            style={{
              border: "2px solid var(--cogni-synapse-purple)",
              animationDelay: "0.5s",
            }}
          />
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center relative z-10"
            style={{
              background: "linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(168, 85, 247, 0.2))",
            }}
          >
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--cogni-synapse-cyan)"
              strokeWidth="2"
              className="animate-pulse-synapse"
            >
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex space-x-1">
            <div
              className="w-2 h-2 rounded-full animate-synapseFlash"
              style={{ background: "var(--cogni-synapse-cyan)" }}
            />
            <div
              className="w-2 h-2 rounded-full animate-synapseFlash"
              style={{ background: "var(--cogni-synapse-purple)", animationDelay: "0.2s" }}
            />
            <div
              className="w-2 h-2 rounded-full animate-synapseFlash"
              style={{ background: "var(--cogni-synapse-pink)", animationDelay: "0.4s" }}
            />
          </div>
        </div>

        <p
          className="mt-4 text-sm"
          style={{
            color: "var(--cogni-text-secondary)",
            fontFamily: "var(--font-mono)",
          }}
        >
          {message}
        </p>
      </div>
    );
  }

  // Inline variant
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="relative mb-6">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center"
          style={{
            background: "linear-gradient(135deg, rgba(0, 212, 255, 0.15), rgba(168, 85, 247, 0.15))",
          }}
        >
          <div className="spinner-gradient" />
        </div>
      </div>
      <p
        className="text-sm"
        style={{
          color: "var(--cogni-text-muted)",
          fontFamily: "var(--font-mono)",
        }}
      >
        {message}
      </p>
    </div>
  );
}
