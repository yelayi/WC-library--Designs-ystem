import apiClient from "./api";
import {
  SearchApiResponse,
  SearchApiParams,
  cleanSearchQuery,
} from "../data/searchData";

export interface SearchBackendOptions {
  signal?: AbortSignal;
  authToken?: string;
  requestId?: string;
}

export class SearchApiError extends Error {
  statusCode?: number;
  isLoadShedding?: boolean;
  isValidationError?: boolean;

  constructor(
    message: string,
    statusCode?: number,
    isLoadShedding = false,
    isValidationError = false,
  ) {
    super(message);
    this.name = "SearchApiError";
    this.statusCode = statusCode;
    this.isLoadShedding = isLoadShedding;
    this.isValidationError = isValidationError;
  }
}

/**
 * Searches the backend /txn/search endpoint based on the query, scope, and limit.
 * Conforms to the API specification:
 * - Method: GET
 * - Path: /txn/search
 * - Query Parameters:
 *    q: Search string (trimmed, duplicate spaces removed, 2-100 characters)
 *    scope: 'all' | 'transactions' | 'companies' (default: 'all')
 *    limit: max hits per group (default: 5)
 * - Headers:
 *    Authorization: Bearer <JWT>
 *    X-Request-ID: Optional UUID for tracing/debugging
 */
export const searchBackend = async (
  params: SearchApiParams,
  options?: SearchBackendOptions,
): Promise<SearchApiResponse> => {
  const cleanedQuery = cleanSearchQuery(params.q);

  if (cleanedQuery.length < 2) {
    throw new SearchApiError(
      "Query too short (< 2 characters)",
      400,
      false,
      true,
    );
  }
  if (cleanedQuery.length > 100) {
    throw new SearchApiError(
      "Query too long (> 100 characters)",
      400,
      false,
      true,
    );
  }

  const queryParams: Record<string, any> = {
    q: cleanedQuery,
    scope: params.scope || "all",
    limit: params.limit ?? 5,
  };

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  // Attach optional X-Request-ID
  const requestId =
    options?.requestId ||
    (typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : undefined);
  if (requestId) {
    headers["X-Request-ID"] = requestId;
  }

  // Attach Authorization if passed or found in client storage
  if (options?.authToken) {
    headers["Authorization"] = options.authToken.startsWith("Bearer ")
      ? options.authToken
      : `Bearer ${options.authToken}`;
  } else if (typeof window !== "undefined") {
    const token =
      localStorage.getItem("token") ||
      localStorage.getItem("access_token") ||
      sessionStorage.getItem("token") ||
      sessionStorage.getItem("access_token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  try {
    const response = await apiClient.get<SearchApiResponse>("/txn/search", {
      params: queryParams,
      headers,
      signal: options?.signal,
    });
    return response.data;
  } catch (err: any) {
    // If canceled/aborted, rethrow immediately for clean caller teardown
    if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
      throw err;
    }

    const status = err?.response?.status;
    if (status === 400) {
      throw new SearchApiError(
        err?.response?.data?.message ||
          "Invalid search query or scope (must be 2-100 characters).",
        400,
        false,
        true,
      );
    }
    if (status === 401) {
      throw new SearchApiError(
        "Unauthorized search request. Please re-login.",
        401,
      );
    }
    if (status === 403) {
      throw new SearchApiError(
        "Forbidden: insufficient permissions for search.",
        403,
      );
    }
    if (status === 503) {
      throw new SearchApiError("Server busy, please try again.", 503, true);
    }

    throw err;
  }
};
