/**
 * API Client
 * Unified HTTP client with error handling and authentication
 */

import { API_KEY, getDefaultHeaders, REQUEST_TIMEOUT } from "../config/api";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public response?: Response
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions extends RequestInit {
  timeout?: number;
}

/**
 * Make an API request with error handling
 */
async function request<T>(
  url: string,
  options: RequestOptions = {}
): Promise<T> {
  const { timeout = REQUEST_TIMEOUT, ...fetchOptions } = options;

  // Merge headers
  const headers = {
    ...getDefaultHeaders(),
    ...options.headers,
  };

  // Create abort controller for timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      throw new ApiError(
        `API request failed: ${response.status} ${errorText}`,
        response.status,
        response
      );
    }

    // Handle empty responses
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      return await response.json();
    }

    return (await response.text()) as unknown as T;
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("Request timeout", 408);
    }

    throw new ApiError(
      error instanceof Error ? error.message : "Network error",
      0
    );
  }
}

/**
 * GET request
 */
export async function get<T>(url: string, options?: RequestOptions): Promise<T> {
  return request<T>(url, { ...options, method: "GET" });
}

/**
 * POST request
 */
export async function post<T>(
  url: string,
  data?: unknown,
  options?: RequestOptions
): Promise<T> {
  return request<T>(url, {
    ...options,
    method: "POST",
    body: data ? JSON.stringify(data) : undefined,
  });
}

/**
 * PUT request
 */
export async function put<T>(
  url: string,
  data?: unknown,
  options?: RequestOptions
): Promise<T> {
  return request<T>(url, {
    ...options,
    method: "PUT",
    body: data ? JSON.stringify(data) : undefined,
  });
}

/**
 * DELETE request
 */
export async function del<T>(url: string, options?: RequestOptions): Promise<T> {
  return request<T>(url, { ...options, method: "DELETE" });
}

/**
 * Upload file
 */
export async function uploadFile<T>(
  url: string,
  file: File,
  fieldName: string = "file"
): Promise<T> {
  const formData = new FormData();
  formData.append(fieldName, file);

  const headers: HeadersInit = {};
  if (API_KEY) {
    headers["X-API-Key"] = API_KEY;
  }

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new ApiError(
      `Upload failed: ${response.status} ${errorText}`,
      response.status
    );
  }

  return response.json();
}

/**
 * Stream response (for SSE)
 */
export async function streamRequest(
  url: string,
  data: unknown,
  onChunk: (chunk: string) => void,
  onError?: (error: Error) => void
): Promise<void> {
  const headers = getDefaultHeaders();

  try {
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new ApiError(`Stream request failed: ${response.status}`, response.status);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new ApiError("No reader available", 0);
    }

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          onChunk(line.slice(6));
        }
      }
    }
  } catch (error) {
    if (onError) {
      onError(error instanceof Error ? error : new Error("Stream error"));
    } else {
      throw error;
    }
  }
}
