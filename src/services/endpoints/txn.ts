import apiClient from "../api";

export type ServiceTypes = "ebill" | "print" | "email";

export const getTransactionsDashboardSummary = async ({
  entity_id,
  start_date,
  end_date,
  service,
  status,
}: {
  entity_id?: string;
  start_date?: string;
  end_date?: string;
  service?: string;
  status?: string;
}) => {
  const params = new URLSearchParams();
  if (entity_id) params.append("entity_id", entity_id);
  if (start_date) params.append("start_date", start_date);
  if (end_date) params.append("end_date", end_date);
  if (service) params.append("service", service);
  if (status) params.append("status", status);
  return await apiClient.get(
    `/txn/transactions/dashboard/summary?${params.toString()}`,
  );
};

export const getTransactionPdf = async (transactionId: string) => {
  return await apiClient.get(`/txn/transactions/${transactionId}/pdf`);
};

export const getTransactionXml = async (transactionId: string) => {
  return await apiClient.get(`/txn/transactions/${transactionId}/xml`);
};

export const getTransactionStatus = async (service?: ServiceTypes) => {
  if (service) {
    return await apiClient.get(
      `/txn/transactions/transaction-status?service_name=${service}`,
    );
  }
  return await apiClient.get(`/txn/transactions/transaction-status`);
};
