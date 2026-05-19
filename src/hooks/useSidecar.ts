import { invoke } from "@tauri-apps/api/core";
import { useState, useEffect } from "react";

interface HealthResponse {
  status: string;
  version: string;
  service: string;
}

export function useSidecar() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await invoke<HealthResponse>("check_sidecar_health");
      setHealth(result);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return { health, loading, error, checkHealth };
}

export function useGreet() {
  const [greeting, setGreeting] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const greet = async (name: string) => {
    setLoading(true);
    try {
      const result = await invoke<{ message: string }>("call_sidecar_greet", { name });
      setGreeting(result.message);
    } catch (err) {
      setGreeting(`Error: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  return { greeting, loading, greet };
}
