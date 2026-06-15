import { renderHook, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock @tauri-apps/api/core
vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

import { invoke } from "@tauri-apps/api/core";
import { useSidecar } from "../useSidecar";

describe("useSidecar", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("starts with booting status", () => {
    vi.mocked(invoke).mockImplementation(() => new Promise(() => {})); // never resolves
    const { result } = renderHook(() => useSidecar());
    expect(result.current.status).toBe("booting");
  });

  it("transitions to online when health check succeeds", async () => {
    vi.mocked(invoke).mockResolvedValue({
      base_url: "http://127.0.0.1:8000",
      status: "online",
      message: "Cogni Sidecar - 0.1.0",
    });

    const { result } = renderHook(() => useSidecar());

    await waitFor(() => expect(result.current.status).toBe("online"));
    expect(result.current.message).toContain("Cogni Sidecar");
    expect(result.current.baseUrl).toBe("http://127.0.0.1:8000");
  });

  it("transitions to offline when health check fails", async () => {
    vi.mocked(invoke).mockResolvedValue({
      base_url: "http://127.0.0.1:8000",
      status: "offline",
      message: "Connection refused",
    });

    const { result } = renderHook(() => useSidecar());

    await waitFor(() => expect(result.current.status).toBe("offline"));
    expect(result.current.message).toContain("Connection refused");
  });

  it("sets error when invoke throws", async () => {
    vi.mocked(invoke).mockRejectedValue("connection refused");

    const { result } = renderHook(() => useSidecar());

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toContain("connection refused");
  });

  it("exposes checkHealth for manual retry", async () => {
    let callCount = 0;
    vi.mocked(invoke).mockImplementation(async () => {
      callCount++;
      if (callCount === 1) {
        return {
          base_url: "http://127.0.0.1:8000",
          status: "offline",
          message: "Connection refused",
        };
      }
      return {
        base_url: "http://127.0.0.1:8000",
        status: "online",
        message: "Cogni Sidecar - 0.1.0",
      };
    });

    const { result } = renderHook(() => useSidecar());

    // Wait for first call to complete
    await waitFor(() => expect(result.current.status).toBe("offline"));

    // Manual retry
    await act(async () => {
      await result.current.checkHealth();
    });

    expect(result.current.status).toBe("online");
    expect(callCount).toBe(2);
  });
});
