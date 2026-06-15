import { invoke } from "@tauri-apps/api/core";
import { useState, useEffect, useCallback, useRef } from "react";

export type SidecarStatusType = "booting" | "online" | "offline" | "error";

interface SidecarState {
  base_url: string;
  status: SidecarStatusType;
  message: string;
}

interface UseSidecarReturn {
  /** Current sidecar status */
  status: SidecarStatusType;
  /** Human-readable status message */
  message: string;
  /** Base URL of the sidecar */
  baseUrl: string;
  /** Whether a health check is in progress */
  loading: boolean;
  /** Error message if the last check failed */
  error: string | null;
  /** Trigger a manual health check */
  checkHealth: () => Promise<void>;
}

/**
 * Hook that manages sidecar health status.
 * Polls the sidecar health endpoint periodically.
 */
export function useSidecar(pollIntervalMs: number = 30000): UseSidecarReturn {
  const [state, setState] = useState<SidecarState>({
    base_url: "http://127.0.0.1:8000",
    status: "booting",
    message: "Checking sidecar...",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await invoke<SidecarState>("check_sidecar_health");
      setState(result);
    } catch (err) {
      const msg = String(err);
      setError(msg);
      setState((prev) => ({
        ...prev,
        status: "error",
        message: msg,
      }));
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial check + periodic polling
  useEffect(() => {
    checkHealth();

    intervalRef.current = setInterval(checkHealth, pollIntervalMs);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [checkHealth, pollIntervalMs]);

  return {
    status: state.status,
    message: state.message,
    baseUrl: state.base_url,
    loading,
    error,
    checkHealth,
  };
}

/**
 * Get current sidecar status without triggering a new health check
 */
export async function getSidecarStatus(): Promise<SidecarState> {
  return invoke<SidecarState>("get_sidecar_status");
}

export function useGreet() {
  const [greeting, setGreeting] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const greet = async (name: string) => {
    setLoading(true);
    try {
      const result = await invoke<{ message: string }>("call_sidecar_greet", {
        name,
      });
      setGreeting(result.message);
    } catch (err) {
      setGreeting(`Error: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  return { greeting, loading, greet };
}
