import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";

interface HealthResponse {
  status: string;
  version: string;
  service: string;
}

interface GreetResponse {
  message: string;
}

function App() {
  const [greeting, setGreeting] = useState("");
  const [healthStatus, setHealthStatus] = useState<string>("");
  const [sidecarGreet, setSidecarGreet] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleGreet = async () => {
    try {
      const result = await invoke<string>("greet", { name: "User" });
      setGreeting(result);
    } catch (error) {
      setGreeting(`Error: ${error}`);
    }
  };

  const handleCheckHealth = async () => {
    setLoading(true);
    try {
      const result = await invoke<HealthResponse>("check_sidecar_health");
      setHealthStatus(`Status: ${result.status}, Version: ${result.version}`);
    } catch (error) {
      setHealthStatus(`Error: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSidecarGreet = async () => {
    try {
      const result = await invoke<GreetResponse>("call_sidecar_greet", { name: "Cogni User" });
      setSidecarGreet(result.message);
    } catch (error) {
      setSidecarGreet(`Error: ${error}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-8">
      <h1 className="text-4xl font-bold mb-4 text-primary-400">
        Cogni
      </h1>
      <p className="text-lg text-gray-400 mb-8">
        Your AI-powered second brain
      </p>

      <div className="space-y-4 w-full max-w-md">
        {/* Rust Greet */}
        <div className="bg-gray-800 p-4 rounded-lg">
          <h2 className="text-lg font-semibold mb-2">Rust Backend</h2>
          <button
            onClick={handleGreet}
            className="w-full px-4 py-2 bg-primary-600 hover:bg-primary-700 rounded transition-colors"
          >
            Greet from Rust
          </button>
          {greeting && (
            <p className="mt-2 text-green-400">{greeting}</p>
          )}
        </div>

        {/* Sidecar Health */}
        <div className="bg-gray-800 p-4 rounded-lg">
          <h2 className="text-lg font-semibold mb-2">Python Sidecar Health</h2>
          <button
            onClick={handleCheckHealth}
            disabled={loading}
            className="w-full px-4 py-2 bg-secondary-600 hover:bg-secondary-700 rounded transition-colors disabled:opacity-50"
          >
            {loading ? "Checking..." : "Check Health"}
          </button>
          {healthStatus && (
            <p className="mt-2 text-green-400">{healthStatus}</p>
          )}
        </div>

        {/* Sidecar Greet */}
        <div className="bg-gray-800 p-4 rounded-lg">
          <h2 className="text-lg font-semibold mb-2">Python Sidecar Greet</h2>
          <button
            onClick={handleSidecarGreet}
            className="w-full px-4 py-2 bg-accent-600 hover:bg-accent-700 rounded transition-colors"
          >
            Greet from Python
          </button>
          {sidecarGreet && (
            <p className="mt-2 text-green-400">{sidecarGreet}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
