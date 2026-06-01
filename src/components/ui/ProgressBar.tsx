interface ProgressBarProps {
  progress: number; // 0-100
  variant?: "default" | "gradient" | "error" | "success";
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  label?: string;
  animated?: boolean;
}

export function ProgressBar({
  progress,
  variant = "gradient",
  size = "sm",
  showLabel = false,
  label,
  animated = true,
}: ProgressBarProps) {
  const clampedProgress = Math.max(0, Math.min(100, progress));

  const getHeight = () => {
    switch (size) {
      case "sm": return "4px";
      case "md": return "6px";
      case "lg": return "8px";
    }
  };

  const getBackground = () => {
    switch (variant) {
      case "default":
        return "var(--cogni-synapse-cyan)";
      case "gradient":
        return "linear-gradient(90deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple), var(--cogni-synapse-pink))";
      case "error":
        return "var(--cogni-synapse-pink)";
      case "success":
        return "var(--cogni-synapse-green)";
    }
  };

  return (
    <div className="w-full">
      {(showLabel || label) && (
        <div className="flex items-center justify-between mb-1.5">
          {label && (
            <span
              className="text-xs"
              style={{
                color: "var(--cogni-text-secondary)",
                fontFamily: "var(--font-display)",
              }}
            >
              {label}
            </span>
          )}
          {showLabel && (
            <span
              className="text-xs"
              style={{
                color: "var(--cogni-text-muted)",
                fontFamily: "var(--font-mono)",
              }}
            >
              {Math.round(clampedProgress)}%
            </span>
          )}
        </div>
      )}
      <div
        className="rounded-full overflow-hidden"
        style={{
          height: getHeight(),
          background: "var(--cogni-bg-elevated)",
        }}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${clampedProgress}%`,
            background: getBackground(),
            transition: animated ? "width 0.4s cubic-bezier(0.4, 0, 0.2, 1)" : "none",
            boxShadow: variant === "gradient" && clampedProgress > 0
              ? "0 0 8px rgba(0, 212, 255, 0.3)"
              : "none",
          }}
        />
      </div>
    </div>
  );
}
