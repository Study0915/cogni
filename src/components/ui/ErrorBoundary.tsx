/**
 * Error Boundary Component
 * Catches React errors and displays a fallback UI
 */

import React, { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          className="flex flex-col items-center justify-center min-h-[400px] p-8"
          style={{
            background: "var(--cogni-bg-surface)",
            border: "1px solid var(--cogni-border)",
            borderRadius: "16px",
          }}
        >
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6"
            style={{
              background: "rgba(236, 72, 153, 0.1)",
            }}
          >
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--cogni-synapse-pink)"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>

          <h2
            className="text-xl font-semibold mb-2"
            style={{
              color: "var(--cogni-text-primary)",
              fontFamily: "var(--font-display)",
            }}
          >
            Something went wrong
          </h2>

          <p
            className="text-sm mb-6 text-center max-w-md"
            style={{ color: "var(--cogni-text-secondary)" }}
          >
            An unexpected error occurred. Please try refreshing the page or
            contact support if the problem persists.
          </p>

          {this.state.error && (
            <details className="mb-6 w-full max-w-md">
              <summary
                className="text-sm cursor-pointer mb-2"
                style={{
                  color: "var(--cogni-text-muted)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                Error Details
              </summary>
              <pre
                className="text-xs p-4 rounded-lg overflow-auto"
                style={{
                  background: "var(--cogni-bg-elevated)",
                  color: "var(--cogni-synapse-pink)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                {this.state.error.message}
                {"\n\n"}
                {this.state.error.stack}
              </pre>
            </details>
          )}

          <div className="flex gap-3">
            <button
              onClick={this.handleReset}
              className="px-6 py-3 rounded-xl transition-all duration-200"
              style={{
                background:
                  "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))",
                color: "white",
                fontFamily: "var(--font-display)",
              }}
            >
              Try Again
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 rounded-xl transition-all duration-200"
              style={{
                background: "var(--cogni-bg-elevated)",
                color: "var(--cogni-text-primary)",
                fontFamily: "var(--font-display)",
                border: "1px solid var(--cogni-border)",
              }}
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Hook to create an error boundary wrapper
 */
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  fallback?: ReactNode
) {
  return function WithErrorBoundaryWrapper(props: P) {
    return (
      <ErrorBoundary fallback={fallback}>
        <Component {...props} />
      </ErrorBoundary>
    );
  };
}
