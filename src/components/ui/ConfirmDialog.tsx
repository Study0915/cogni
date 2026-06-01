import { useState, useEffect, useCallback } from "react";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "info";
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [isExiting, setIsExiting] = useState(false);

  const handleCancel = useCallback(() => {
    setIsExiting(true);
    setTimeout(() => {
      setIsExiting(false);
      onCancel();
    }, 200);
  }, [onCancel]);

  const handleConfirm = useCallback(() => {
    setIsExiting(true);
    setTimeout(() => {
      setIsExiting(false);
      onConfirm();
    }, 200);
  }, [onConfirm]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleCancel();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, handleCancel]);

  if (!isOpen && !isExiting) return null;

  const getVariantColor = () => {
    switch (variant) {
      case "danger": return "var(--cogni-synapse-pink)";
      case "warning": return "#f59e0b";
      case "info": return "var(--cogni-synapse-cyan)";
    }
  };

  const getVariantBg = () => {
    switch (variant) {
      case "danger": return "rgba(236, 72, 153, 0.1)";
      case "warning": return "rgba(245, 158, 11, 0.1)";
      case "info": return "rgba(0, 212, 255, 0.1)";
    }
  };

  const getVariantIcon = () => {
    const color = getVariantColor();
    switch (variant) {
      case "danger":
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        );
      case "warning":
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        );
      case "info":
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      onClick={handleCancel}
      style={{
        opacity: isExiting ? 0 : 1,
        transition: "opacity 0.2s ease",
      }}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0"
        style={{
          background: "rgba(0, 0, 0, 0.5)",
          backdropFilter: "blur(4px)",
        }}
      />

      {/* Dialog */}
      <div
        className="relative w-full max-w-sm rounded-2xl overflow-hidden animate-scaleIn"
        style={{
          background: "var(--cogni-bg-surface)",
          border: "1px solid var(--cogni-border)",
          boxShadow: "0 0 40px rgba(0, 0, 0, 0.3)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          {/* Icon */}
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: getVariantBg() }}
          >
            {getVariantIcon()}
          </div>

          {/* Title */}
          <h3
            className="text-lg font-semibold text-center mb-2"
            style={{
              color: "var(--cogni-text-primary)",
              fontFamily: "var(--font-display)",
            }}
          >
            {title}
          </h3>

          {/* Message */}
          <p
            className="text-sm text-center mb-6"
            style={{ color: "var(--cogni-text-secondary)" }}
          >
            {message}
          </p>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={handleCancel}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
              style={{
                background: "var(--cogni-bg-elevated)",
                color: "var(--cogni-text-secondary)",
                fontFamily: "var(--font-display)",
                border: "1px solid var(--cogni-border)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "var(--cogni-bg-hover)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "var(--cogni-bg-elevated)";
              }}
            >
              {cancelLabel}
            </button>
            <button
              onClick={handleConfirm}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
              style={{
                background: `linear-gradient(135deg, ${getVariantColor()}, ${getVariantColor()}dd)`,
                color: "white",
                fontFamily: "var(--font-display)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = "0.9";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = "1";
              }}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
