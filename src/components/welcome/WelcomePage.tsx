import { useState, useEffect } from "react";

interface WelcomeProps {
  onDismiss: () => void;
}

export function WelcomePage({ onDismiss }: WelcomeProps) {
  const [step, setStep] = useState(0);

  const steps = [
    {
      title: "Welcome to Cogni",
      description: "Your AI-powered second brain. Let's get you started.",
      icon: (
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--cogni-synapse-cyan)" strokeWidth="1.5">
          <path d="M12 2L2 7l10 5 10-5-10-5z" />
          <path d="M2 17l10 5 10-5" />
          <path d="M2 12l10 5 10-5" />
        </svg>
      ),
    },
    {
      title: "Add Knowledge",
      description: "Drag and drop files to add them to your knowledge base. Supports PDF, Markdown, Code, Images, and Audio.",
      icon: (
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--cogni-synapse-purple)" strokeWidth="1.5">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      ),
    },
    {
      title: "Explore Connections",
      description: "See how your knowledge connects through an interactive graph visualization.",
      icon: (
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--cogni-synapse-green)" strokeWidth="1.5">
          <circle cx="12" cy="12" r="3" />
          <circle cx="4" cy="6" r="2" />
          <circle cx="20" cy="6" r="2" />
          <circle cx="4" cy="18" r="2" />
          <circle cx="20" cy="18" r="2" />
          <line x1="9.5" y1="10.5" x2="5.5" y2="7.5" />
          <line x1="14.5" y1="10.5" x2="18.5" y2="7.5" />
          <line x1="9.5" y1="13.5" x2="5.5" y2="16.5" />
          <line x1="14.5" y1="13.5" x2="18.5" y2="16.5" />
        </svg>
      ),
    },
    {
      title: "Ask Questions",
      description: "Use the AI assistant to search and understand your knowledge base.",
      icon: (
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--cogni-synapse-pink)" strokeWidth="1.5">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      title: "You're Ready!",
      description: "Start building your knowledge base. Press Ctrl+K to search anytime.",
      icon: (
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--cogni-synapse-cyan)" strokeWidth="1.5">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      ),
    },
  ];

  const currentStep = steps[step];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0, 0, 0, 0.8)", backdropFilter: "blur(8px)" }}
    >
      <div
        className="w-full max-w-lg rounded-2xl overflow-hidden animate-fadeIn"
        style={{
          background: "var(--cogni-bg-surface)",
          border: "1px solid var(--cogni-border)",
          boxShadow: "0 0 60px rgba(0, 212, 255, 0.2)",
        }}
      >
        {/* Progress */}
        <div className="p-4">
          <div className="flex gap-2">
            {steps.map((_, idx) => (
              <div
                key={idx}
                className="flex-1 h-1 rounded-full transition-all"
                style={{
                  background: idx <= step ? "var(--cogni-synapse-cyan)" : "var(--cogni-bg-elevated)",
                }}
              />
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-8 text-center">
          <div
            className="w-24 h-24 mx-auto mb-6 rounded-2xl flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, rgba(0, 212, 255, 0.1), rgba(168, 85, 247, 0.1))",
            }}
          >
            {currentStep.icon}
          </div>
          <h2
            className="text-2xl font-bold mb-3"
            style={{
              color: "var(--cogni-text-primary)",
              fontFamily: "var(--font-display)",
            }}
          >
            {currentStep.title}
          </h2>
          <p
            className="text-lg"
            style={{ color: "var(--cogni-text-secondary)" }}
          >
            {currentStep.description}
          </p>
        </div>

        {/* Actions */}
        <div className="p-6 flex justify-between" style={{ borderTop: "1px solid var(--cogni-border)" }}>
          {step > 0 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="px-6 py-2 rounded-xl transition-all"
              style={{
                background: "var(--cogni-bg-elevated)",
                color: "var(--cogni-text-secondary)",
                fontFamily: "var(--font-display)",
              }}
            >
              Back
            </button>
          ) : (
            <div />
          )}
          {step < steps.length - 1 ? (
            <button
              onClick={() => setStep(step + 1)}
              className="px-6 py-2 rounded-xl transition-all"
              style={{
                background: "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))",
                color: "white",
                fontFamily: "var(--font-display)",
              }}
            >
              Next
            </button>
          ) : (
            <button
              onClick={onDismiss}
              className="px-6 py-2 rounded-xl transition-all"
              style={{
                background: "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))",
                color: "white",
                fontFamily: "var(--font-display)",
              }}
            >
              Get Started
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
