// This file is assumed to exist based on the usage in ebillApi.ts and ebillApi.test.ts
// A basic implementation is provided for context.

export const resolveApiUrl = (apiUrl?: string): string | undefined => {
  if (apiUrl) return apiUrl;
  if (
    typeof window !== "undefined" &&
    (window as any)._env_ &&
    (window as any)._env_.VITE_API_URL
  ) {
    return (window as any)._env_.VITE_API_URL;
  }
  if (typeof import.meta.env !== "undefined" && import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL as string;
  }
  return undefined; // Or a default URL
};

const getRuntimeEnvValue = (key: string): string => {
  if (typeof window !== "undefined" && (window as any)._env_?.[key]) {
    return (window as any)._env_[key];
  }
  return (import.meta.env as any)?.[key] || "";
};

/** Build a normalized URL for a versioned service endpoint (for APIs using fetch). */
export const resolveServiceApiUrl = (
  serviceName: string,
  path: string,
  apiUrl?: string,
): string | undefined => {
  const baseUrl = resolveApiUrl(apiUrl);
  if (!baseUrl) return undefined;

  const serverMode =
    getRuntimeEnvValue("VITE_SERVER_MODE").toLowerCase() || "development";
  const version =
    serverMode === "development"
      ? ""
      : getRuntimeEnvValue(`VITE_${serviceName.toUpperCase()}_VERSION`).trim();
  const servicePath = [version, serviceName, path.replace(/^\/+/, "")]
    .filter(Boolean)
    .join("/");

  return `${baseUrl.replace(/\/+$/, "")}/${servicePath}`;
};

export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  errorData?: any;
}

export async function fetchApi<T>(
  url: string,
  options?: RequestInit,
): Promise<ApiResponse<T>> {
  try {
    let finalUrl = url;
    if (typeof window !== "undefined" && finalUrl.startsWith("http://")) {
      if (
        window.location.protocol === "https:" ||
        finalUrl.includes("iomarket.in")
      ) {
        finalUrl = finalUrl.replace(/^http:\/\//i, "https://");
      }
    }
    const response = await fetch(finalUrl, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });

    if (!response.ok) {
      let errorMessage = `API request failed with status ${response.status}`;
      let errorData: any = null;
      try {
        errorData = await response.json();
        errorMessage = errorData.message || errorData.detail || errorMessage;
      } catch {
        errorMessage = (await response.text()) || errorMessage;
      }
      return { data: null, error: errorMessage, errorData };
    }

    const data: T = await response.json();
    return { data, error: null };
  } catch (error: any) {
    console.error("Network or parsing error:", error);
    return { data: null, error: error.message || "Network error" };
  }
}

const apiClient = {
  // Placeholder for other methods if needed, but fetchApi is used directly in ebillApi.ts
};

export default apiClient;
