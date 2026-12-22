import apiClient from "./api";

// ---------------------------------------------------------------------------
// Endpoint
// ---------------------------------------------------------------------------
const GRAFANA_LOGS_ENDPOINT = "/grafana/settings-logs";
const TRANSACTION_LOGS_ENDPOINT = "/grafana/transaction-logs";

// ---------------------------------------------------------------------------
// Request params
// ---------------------------------------------------------------------------
export interface GrafanaLogsParams {
  /** Maximum number of raw log lines to retrieve from Grafana */
  limit?: number;
  /** ISO-8601 start date, e.g. "2024-05-01T00:00:00" */
  from_date?: string;
  /** ISO-8601 end date, e.g. "2024-05-01T00:00:00" */
  to_date?: string;
  /** Page number (1-based) for paginated results */
  page?: number;
  /** Number of items per page */
  page_size?: number;
  /** Free-text filter expression applied across all log fields */
  filter_expr?: string;
  /** Time range in nanoseconds (e.g. 86400000000000 = 24 h) */
  range_ns?: number;
  /** HTTP status code filter, e.g. 200 */
  messagetype?: string;
  /** Substring filter on the log message field */
  message?: string;
  /** Tenant identifier filter */
  tenant?: string;
  /** Sub-tenant identifier filter */
  sub_tenant?: string;
  /** Service name filter */
  service?: string;
  /** User name filter */
  user?: string;
  /** Status filter (e.g. "SUCCESS", "CLIENT_ERROR", "TECHNICAL_ERROR") */
  status?: string;
  /** Document number filter */
  document_number?: string;
  /** Action filter */
  action?: string;
  /** Inbound channel filter */
  inbound_channel?: string;
  /** Outbound channel filter */
  outbound_channel?: string;
  /** Outbound service filter */
  outbound_service?: string;
}

// ---------------------------------------------------------------------------
// Response types
// ---------------------------------------------------------------------------

/** A single log entry as returned inside `results[]` by the Grafana logs API */
export interface GrafanaLogEntry {
  messagetype: number | null;
  tenant: string | null;
  sub_tenant: string | null;
  message: string;
  details?: string;
  /** The service name (e.g. "octo-octapus-service") */
  service?: string;
  /** The process / channel-configuration name (e.g. "channel-configuration") — used as Service in the UI */
  process: string;
  /** HTTP verb or operation name (e.g. "GET", "UPDATE", "DELETE") — used as Action in the UI */
  action: string;
  /** Log status string (e.g. "SUCCESS", "CLIENT_ERROR", "TECHNICAL_ERROR") — used as Type badge in the UI */
  status: string | null;
  inbound_channel: string | null;
  outbound_channel: string | null;
  outbound_service: string | null;
  document_number: string | null;
  filename: string | null;
  uniqueid: string;
  user: {
    name: string;
  };
  timestamp: string;
  guid: string;
  extra?: unknown | null;
}

/** Pagination metadata returned by the Grafana logs endpoint */
export interface GrafanaPagination {
  page: number;
  page_size: number;
  total_entries: number;
  total_pages: number;
}

/** Top-level response wrapper returned by the Grafana logs endpoint */
export interface GrafanaLogsResponse {
  containers: string;
  pagination: GrafanaPagination;
  results: GrafanaLogEntry[];
}

// ---------------------------------------------------------------------------
// Service function
// ---------------------------------------------------------------------------

/**
 * Fetches system logs from the Grafana logs endpoint.
 *
 * @param params - Query parameters to filter/paginate log results.
 * @returns A promise resolving to the paginated log response.
 *
 * @example
 * const response = await fetchGrafanaLogs({
 *   limit: 1000,
 *   from_datetime: '2024-05-01T00:00:00',
 *   to_datetime: '2024-05-01T23:59:59',
 *   page: 1,
 *   page_size: 15,
 * });
 */
export const fetchGrafanaLogs = async (
  params: GrafanaLogsParams,
): Promise<GrafanaLogsResponse> => {
  const response = await apiClient.get<GrafanaLogsResponse>(
    GRAFANA_LOGS_ENDPOINT,
    {
      params,
      // Axios default serialiser encodes spaces as '+' (form-encoding).
      // The API expects spaces as-is (or %20), so we use encodeURIComponent
      // which produces e.g. "2026-06-10%2006%3A23%3A18.045577".
      paramsSerializer: (p: Record<string, unknown>) =>
        Object.entries(p)
          .filter(([, v]) => v !== undefined && v !== null && v !== "")
          .map(([k, v]) =>
            Array.isArray(v)
              ? `${encodeURIComponent(k)}=${encodeURIComponent(JSON.stringify(v))}`
              : `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`,
          )
          .join("&"),
    },
  );
  return response.data;
};

/**
 * Fetches transaction logs from the Grafana logs endpoint.
 *
 * @param params - Query parameters to filter/paginate log results.
 * @returns A promise resolving to the paginated log response.
 */
export const fetchTransactionLogs = async (
  params: GrafanaLogsParams,
): Promise<GrafanaLogsResponse> => {
  const response = await apiClient.get<GrafanaLogsResponse>(
    TRANSACTION_LOGS_ENDPOINT,
    {
      params,
      paramsSerializer: (p: Record<string, unknown>) =>
        Object.entries(p)
          .filter(([, v]) => v !== undefined && v !== null && v !== "")
          .map(([k, v]) =>
            Array.isArray(v)
              ? `${encodeURIComponent(k)}=${encodeURIComponent(JSON.stringify(v))}`
              : `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`,
          )
          .join("&"),
    },
  );
  return response.data;
};
