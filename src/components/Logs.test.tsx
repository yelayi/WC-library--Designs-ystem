import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, Mock } from "vitest";
import "@testing-library/jest-dom";
import Logs from "./Logs";
import { fetchTransactionLogs } from "../services/grafanaApi";
import { fetchCompanies } from "../services/endpoints/cdm";
import { useToast } from "./ToastContext";
import { AxiosError } from "axios";

vi.mock("../services/grafanaApi", () => ({
  fetchTransactionLogs: vi.fn(),
}));

vi.mock("../services/endpoints/cdm", () => ({
  fetchCompanies: vi.fn(),
}));

vi.mock("./ToastContext", () => ({
  useToast: vi.fn(() => ({ error: vi.fn(), success: vi.fn() })),
}));

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({ t: (key: string) => key, language: "en" })),
}));

vi.mock("./DateRangeFilter", () => ({
  DateRangeFilter: ({ onFilterChange }: any) => (
    <input
      data-testid="mock-date-range"
      onChange={(e) => onFilterChange(e.target.value)}
    />
  ),
}));

describe("Logs Component", () => {
  const mockToast = { error: vi.fn(), success: vi.fn() };

  const mockLogData = {
    results: [
      {
        guid: "log-1",
        timestamp: "2023-10-10T10:00:00Z",
        document_number: "DOC-123",
        filename: "invoice.pdf",
        sub_tenant: "ent-1",
        action: "Initiated",
        outbound_service: "EBILL",
        status: "SUCCESS",
        details: "Log details here",
      },
    ],
    pagination: { total_entries: 1, current_page: 1, total_pages: 1 },
  };

  const mockCompanyData = {
    data: [{ id: "ent-1", name: "Test Company LLC" }],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useToast as Mock).mockReturnValue(mockToast);
    (fetchCompanies as Mock).mockResolvedValue(mockCompanyData);
    (fetchTransactionLogs as Mock).mockResolvedValue(mockLogData);
  });

  it("renders and fetches logs on mount", async () => {
    render(<Logs isAdmin={true} />);

    await waitFor(() => {
      expect(fetchTransactionLogs).toHaveBeenCalledTimes(1);
    });

    // Check if table rows are populated
    expect(screen.getByText("DOC-123")).toBeInTheDocument();
    expect(screen.getByText("invoice.pdf")).toBeInTheDocument();
    expect(screen.getByText(/Test Company LLC/i)).toBeInTheDocument(); // Resolves company name
    expect(screen.getAllByText(/action_initiated/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/status_success/i).length).toBeGreaterThan(0);
  });

  it("handles api error and shows toast", async () => {
    (fetchTransactionLogs as Mock).mockRejectedValue(
      new Error("Network error"),
    );

    render(<Logs isAdmin={true} />);

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith("failed_to_fetch_loki_logs");
    });
  });

  it("triggers debounced text filter search", async () => {
    render(<Logs isAdmin={true} />);

    await waitFor(() => {
      expect(fetchTransactionLogs).toHaveBeenCalledTimes(1);
    });

    const inputs = screen.getAllByPlaceholderText("filter_placeholder_admin");
    // Assuming document_number is the first input
    fireEvent.change(inputs[0], { target: { value: "DOC-456" } });

    // Should not call immediately due to debounce
    expect(fetchTransactionLogs).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(fetchTransactionLogs).toHaveBeenCalledTimes(2);
      expect(fetchTransactionLogs).toHaveBeenLastCalledWith(
        expect.objectContaining({ document_number: "DOC-456" }),
      );
    });
  });

  it("triggers immediate select filter search", async () => {
    render(<Logs isAdmin={true} />);

    await waitFor(() => {
      expect(fetchTransactionLogs).toHaveBeenCalledTimes(1);
    });

    // CustomSelect for Action (Index 0 is Company when isAdmin is true, Index 1 is Action)
    const triggers = screen.getAllByText("all");
    fireEvent.click(triggers[1]);

    const option = await screen.findByText("action_error");
    fireEvent.click(option);

    // Should call immediately
    await waitFor(() => {
      expect(fetchTransactionLogs).toHaveBeenCalledTimes(2);
      expect(fetchTransactionLogs).toHaveBeenLastCalledWith(
        expect.objectContaining({ action: "Error" }),
      );
    });
  });

  it("passes entityId as sub_tenant when not admin", async () => {
    render(<Logs isAdmin={false} entityId="ent-999" />);

    await waitFor(() => {
      expect(fetchTransactionLogs).toHaveBeenCalledWith(
        expect.objectContaining({ sub_tenant: "ent-999" }),
      );
    });
  });

  it("formats timestamp correctly gracefully falling back on parse errors", async () => {
    (fetchTransactionLogs as Mock).mockResolvedValue({
      results: [
        {
          guid: "log-invalid",
          timestamp: "invalid-date",
          document_number: "DOC-INV",
        },
      ],
      pagination: { total_entries: 1, current_page: 1, total_pages: 1 },
    });

    render(<Logs isAdmin={true} />);

    await waitFor(() => {
      expect(screen.getByText("invalid-date")).toBeInTheDocument();
    });
  });
});
