import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, Mock } from "vitest";
import "@testing-library/jest-dom";
import SettingsLogs from "./SettingsLogs";
import { fetchGrafanaLogs } from "../services/grafanaApi";
import { fetchCompanies } from "../services/endpoints/cdm";
import { toast } from "./ToastContext";

vi.mock("../services/grafanaApi", () => ({
  fetchGrafanaLogs: vi.fn(),
}));

vi.mock("../services/endpoints/cdm", () => ({
  fetchCompanies: vi.fn(),
}));

vi.mock("./ToastContext", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
  useToast: vi.fn(() => ({ error: vi.fn(), success: vi.fn() })),
}));

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({ t: (key: string) => key, language: "en" })),
}));

// Mock DateRangeFilter to avoid complex Datepicker rendering
vi.mock("./DateRangeFilter", () => ({
  DateRangeFilter: ({ onFilterChange }: any) => (
    <input
      data-testid="mock-date-range"
      onChange={(e) => onFilterChange(e.target.value)}
    />
  ),
}));

describe("SettingsLogs Component", () => {
  const mockLogData = {
    results: [
      {
        guid: "log-1",
        timestamp: "2023-10-10T10:00:00Z",
        user: { name: "System User" },
        sub_tenant: "ent-1",
        process: "channel-configuration",
        action: "POST",
        status: "SUCCESS",
        message: "Configuration created",
      },
    ],
    pagination: { total_entries: 1, current_page: 1, total_pages: 1 },
  };

  const mockCompanyData = {
    data: {
      data: [{ id: "ent-1", name: "Test Company LLC" }],
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (fetchCompanies as Mock).mockResolvedValue(mockCompanyData);
    (fetchGrafanaLogs as Mock).mockResolvedValue(mockLogData);
  });

  it("renders and fetches logs on mount", async () => {
    render(<SettingsLogs isAdmin={true} />);

    await waitFor(() => {
      expect(fetchGrafanaLogs).toHaveBeenCalledTimes(1);
    });

    // Check if table rows are populated
    expect(screen.getByText("System User")).toBeInTheDocument();
    expect(screen.getByText(/Test Company LLC/i)).toBeInTheDocument(); // Resolves company name
    expect(screen.getAllByText("channel-configuration").length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText("Configuration created")).toBeInTheDocument();
    expect(screen.getAllByText(/status_success/i).length).toBeGreaterThan(0);
  });

  it("handles api error and shows toast", async () => {
    (fetchGrafanaLogs as Mock).mockRejectedValue(new Error("Network error"));

    render(<SettingsLogs isAdmin={true} />);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("failed_to_fetch_loki_logs");
    });
  });

  it("triggers debounced text filter search for user", async () => {
    render(<SettingsLogs isAdmin={true} />);

    await waitFor(() => {
      expect(fetchGrafanaLogs).toHaveBeenCalledTimes(1);
    });

    const inputs = screen.getAllByPlaceholderText("filter_placeholder_admin");
    // Assume user is the first input (it follows the order in the DOM)
    fireEvent.change(inputs[0], { target: { value: "Admin" } });

    // Should not call immediately due to debounce
    expect(fetchGrafanaLogs).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(fetchGrafanaLogs).toHaveBeenCalledTimes(2);
      expect(fetchGrafanaLogs).toHaveBeenLastCalledWith(
        expect.objectContaining({ user: "Admin" }),
      );
    });
  });

  it("triggers immediate select filter search", async () => {
    render(<SettingsLogs isAdmin={true} />);

    await waitFor(() => {
      expect(fetchGrafanaLogs).toHaveBeenCalledTimes(1);
    });

    // CustomSelect for Service (process) (Index 0 is Company when isAdmin is true, Index 1 is Service)
    const triggers = screen.getAllByText("all");
    fireEvent.click(triggers[1]);

    const option = await screen.findByText("process_configuration");
    fireEvent.click(option);

    // Should call immediately
    await waitFor(() => {
      expect(fetchGrafanaLogs).toHaveBeenCalledTimes(2);
      expect(fetchGrafanaLogs).toHaveBeenLastCalledWith(
        expect.objectContaining({ process: "process-configuration" }),
      );
    });
  });

  it("passes entityId as sub_tenant when not admin", async () => {
    render(<SettingsLogs isAdmin={false} entityId="ent-999" />);

    await waitFor(() => {
      expect(fetchGrafanaLogs).toHaveBeenCalledWith(
        expect.objectContaining({ sub_tenant: "ent-999" }),
      );
    });
  });

  it("handles date range filter", async () => {
    render(<SettingsLogs isAdmin={true} />);

    await waitFor(() => {
      expect(fetchGrafanaLogs).toHaveBeenCalledTimes(1);
    });

    const dateInput = screen.getByTestId("mock-date-range");
    const mockDateRange = JSON.stringify({
      from: "2023-01-01",
      to: "2023-01-31",
    });
    fireEvent.change(dateInput, { target: { value: mockDateRange } });

    await waitFor(() => {
      expect(fetchGrafanaLogs).toHaveBeenCalledTimes(2);
      // It sets from_date and to_date formatted
    });
  });
});
