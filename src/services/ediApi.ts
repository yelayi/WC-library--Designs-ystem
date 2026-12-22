import { fetchApi, ApiResponse, resolveApiUrl } from "./apiClient";
import { EdiConnection } from "../components/EdiConfiguration";

// Mock Data for development when the backend API is not ready
const MOCK_CONNECTIONS: EdiConnection[] = [
  {
    id: "EDI-1029",
    name: "Migros Genossenschaft",
    email: "edi-gateway@migros.ch",
    direction: "SEND",
    type: "INVOICE",
  },
  {
    id: "EDI-1030",
    name: "Coop Schweiz",
    email: "invoices@coop.ch",
    direction: "RECEIVE",
    type: "ORDER",
  },
  {
    id: "EDI-1031",
    name: "Galaxus AG",
    email: "b2b-gateway@galaxus.ch",
    direction: "SEND",
    type: "DELIVERY NOTES",
  },
];

export interface CreateEdiPayload {
  direction: string;
  docType: string;
  contact: string;
  gateway: string;
}

/**
 * Fetches the EDI Connections.
 * If apiUrl is provided, it uses the live API, otherwise it defaults to simulated Mock Data.
 */
export const getEdiConnections = async (
  apiUrl?: string,
): Promise<ApiResponse<EdiConnection[]>> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  if (!resolvedApiUrl) {
    return new Promise((resolve) =>
      setTimeout(() => resolve({ data: MOCK_CONNECTIONS, error: null }), 600),
    );
  }
  return fetchApi<EdiConnection[]>(`${resolvedApiUrl}/edi/connections`);
};

export const createEdiConnection = async (
  payload: CreateEdiPayload,
  apiUrl?: string,
): Promise<ApiResponse<EdiConnection>> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  if (!resolvedApiUrl) {
    // Create a simulated entry
    const newId = `EDI-${Math.floor(1000 + Math.random() * 9000)}`;
    const newConn: EdiConnection = {
      id: newId,
      name: `Contact ID ${payload.contact || "Unknown"}`,
      email: payload.gateway,
      direction: payload.direction,
      type: payload.docType,
    };
    // Simulated networking delay
    return new Promise((resolve) =>
      setTimeout(() => resolve({ data: newConn, error: null }), 800),
    );
  }

  return fetchApi<EdiConnection>(`${resolvedApiUrl}/edi/connections`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

export const updateEdiConnection = async (
  id: string,
  payload: Partial<EdiConnection>,
  apiUrl?: string,
): Promise<ApiResponse<EdiConnection>> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  if (!resolvedApiUrl) {
    return new Promise((resolve) =>
      setTimeout(
        () =>
          resolve({ data: { id, ...payload } as EdiConnection, error: null }),
        600,
      ),
    );
  }
  return fetchApi<EdiConnection>(`${resolvedApiUrl}/edi/connections/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
};

export const deleteEdiConnection = async (
  id: string,
  apiUrl?: string,
): Promise<ApiResponse<boolean>> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  if (!resolvedApiUrl) {
    return new Promise((resolve) =>
      setTimeout(() => resolve({ data: true, error: null }), 600),
    );
  }
  return fetchApi<boolean>(`${resolvedApiUrl}/edi/connections/${id}`, {
    method: "DELETE",
  });
};
