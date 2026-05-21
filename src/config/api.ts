/**
 * API Configuration
 * Centralized configuration for all API endpoints
 */

// API base URL from environment variable or default
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

// API Key for authentication
export const API_KEY = import.meta.env.VITE_API_KEY || "";

// API endpoints
export const API_ENDPOINTS = {
  // Items
  items: `${API_BASE_URL}/api/items`,
  item: (id: string) => `${API_BASE_URL}/api/items/${id}`,
  
  // Ingest
  ingest: `${API_BASE_URL}/api/ingest`,
  ingestFile: `${API_BASE_URL}/api/ingest/file`,
  
  // Chat
  chat: `${API_BASE_URL}/api/chat`,
  chatStream: `${API_BASE_URL}/api/chat/stream`,
  chatHealth: `${API_BASE_URL}/api/chat/health`,
  
  // Graph
  graph: `${API_BASE_URL}/api/graph`,
  
  // Insights
  insightsSummary: `${API_BASE_URL}/api/insights/summary`,
  insightsGaps: `${API_BASE_URL}/api/insights/gaps`,
  insightsRecommendations: `${API_BASE_URL}/api/insights/recommendations`,
  
  // Settings
  settings: `${API_BASE_URL}/api/settings`,
  
  // Health
  health: `${API_BASE_URL}/health`,
} as const;

// Default request headers
export const getDefaultHeaders = (): HeadersInit => {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  
  if (API_KEY) {
    headers["X-API-Key"] = API_KEY;
  }
  
  return headers;
};

// Request timeout in milliseconds
export const REQUEST_TIMEOUT = 30000;
