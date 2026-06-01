import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { SearchModal } from "../SearchModal";

// Mock useSearchManager
vi.mock("../../../hooks/useSearchManager", () => ({
  useSearchManager: vi.fn(() => ({
    search: vi.fn(),
    cancel: vi.fn(),
    isLoading: false,
    results: [],
    error: null,
    searchMode: "vector",
    indexStatus: { loaded: true, total_chunks: 100, loaded_chunks: 100 },
    hasMore: false,
    totalResults: 0,
    loadMore: vi.fn(),
  })),
}));

// Mock Toast
vi.mock("../../ui/Toast", () => ({
  useToast: () => ({ addToast: vi.fn() }),
  ToastProvider: ({ children }: { children: React.ReactNode }) => children,
}));

describe("SearchModal", () => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    onSelect: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("renders when isOpen is true", () => {
    render(<SearchModal {...defaultProps} />);
    expect(screen.getByPlaceholderText("Search your knowledge base...")).toBeTruthy();
  });

  it("does not render when isOpen is false", () => {
    render(<SearchModal {...defaultProps} isOpen={false} />);
    expect(screen.queryByPlaceholderText("Search your knowledge base...")).toBeNull();
  });

  it("shows filter buttons", () => {
    render(<SearchModal {...defaultProps} />);
    expect(screen.getByText("All")).toBeTruthy();
    expect(screen.getByText("\u{1F4C4} PDF")).toBeTruthy();
    expect(screen.getByText("\u{1F4DD} Notes")).toBeTruthy();
  });

  it("shows keyboard shortcuts in footer", () => {
    render(<SearchModal {...defaultProps} />);
    expect(screen.getByText("↑↓ Navigate")).toBeTruthy();
    expect(screen.getByText("↵ Select")).toBeTruthy();
    expect(screen.getByText("esc Close")).toBeTruthy();
  });
});
