import { useState } from "react";

function App() {
  const [greeting, setGreeting] = useState("");

  const handleGreet = async () => {
    // This will be replaced with actual Tauri command
    setGreeting("Hello from Cogni!");
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center">
      <h1 className="text-4xl font-bold mb-8 text-primary-400">
        Cogni
      </h1>
      <p className="text-lg text-gray-400 mb-8">
        Your AI-powered second brain
      </p>
      <button
        onClick={handleGreet}
        className="px-6 py-3 bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors"
      >
        Get Started
      </button>
      {greeting && (
        <p className="mt-4 text-green-400">{greeting}</p>
      )}
    </div>
  );
}

export default App;
