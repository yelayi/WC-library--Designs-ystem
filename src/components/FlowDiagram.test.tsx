import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, Mock } from "vitest";
import "@testing-library/jest-dom";
import { FlowDiagram, getPresetDateRange } from "./FlowDiagram";
import { getTransactionsDashboardSummary } from "../services/endpoints/txn";
import { fetchCompanies } from "../services/endpoints/cdm";

vi.mock("../services/endpoints/txn", () => ({
  getTransactionsDashboardSummary: vi.fn(),
  getTransactionStatus: vi.fn().mockResolvedValue({ data: [] }),
}));

vi.mock("../services/endpoints/cdm", () => ({
  fetchCompanies: vi.fn(),
}));

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({ t: (key: string) => key, language: "en" })),
}));

describe("FlowDiagram Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockDashboardSummary = {
    data: {
      outbound: [
        {
          service_name: "ebill",
          total: 1000,
          effective: 950,
          error: 50,
          fallback: 0,
        },
        {
          service_name: "email",
          total: 2000,
          effective: 1900,
          error: 80,
          fallback: 20,
        },
        {
          service_name: "print",
          total: 500,
          effective: 490,
          error: 10,
          fallback: 0,
        },
      ],
    },
  };

  it("renders correctly and fetches data as admin", async () => {
    (fetchCompanies as Mock).mockResolvedValue({
      data: { data: [{ id: "1", name: "Test Corp" }] },
    });
    (getTransactionsDashboardSummary as Mock).mockResolvedValue({
      data: mockDashboardSummary.data,
    });

    render(<FlowDiagram isAdmin={true} />);

    await waitFor(() => {
      // It should calculate the outbound metrics based on mock data
      // 950 + 1900 + 490 = 3340 formatted with commas (3,340)
      expect(screen.getByText("3,340")).toBeInTheDocument();
    });

    // It should render the 3 outbound nodes
    expect(screen.getAllByText(/ebill_network/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/digital_email/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/physical_print/i).length).toBeGreaterThan(0);
  });

  it("passes entityId as a filter if not admin", async () => {
    (getTransactionsDashboardSummary as Mock).mockResolvedValue({
      data: mockDashboardSummary.data,
    });

    render(<FlowDiagram isAdmin={false} entityId="ent-123" />);

    await waitFor(() => {
      expect(getTransactionsDashboardSummary).toHaveBeenCalledWith(
        expect.objectContaining({ entity_id: "ent-123" }),
      );
    });
  });

  it("applies dateRange filters successfully", async () => {
    (getTransactionsDashboardSummary as Mock).mockResolvedValue({
      data: mockDashboardSummary.data,
    });

    render(
      <FlowDiagram
        isAdmin={false}
        filters={{
          company: "All",
          view: "debitor",
          status: "All",
          channel: "All",
          dateRange: "Today",
        }}
      />,
    );

    await waitFor(() => {
      expect(getTransactionsDashboardSummary).toHaveBeenCalledWith(
        expect.objectContaining({
          start_date: expect.any(String),
          end_date: expect.any(String),
        }),
      );
    });
  });

  it("only calls onFilterChange when update button is clicked, not on every selection", async () => {
    (getTransactionsDashboardSummary as Mock).mockResolvedValue({
      data: mockDashboardSummary.data,
    });

    const mockSetChannel = vi.fn();
    const mockSetStatus = vi.fn();
    const mockSetCompany = vi.fn();

    render(
      <FlowDiagram
        isAdmin={false}
        filters={{
          company: "All",
          view: "debitor",
          status: "All",
          channel: "All",
          dateRange: "Today",
        }}
        onFilterChange={{
          setCompany: mockSetCompany,
          setView: vi.fn(),
          setStatus: mockSetStatus,
          setChannel: mockSetChannel,
        }}
      />,
    );

    // Open the advanced filter popup by clicking the filter button
    const filterButton = screen.getByRole("button", {
      name: /advanced_filter/i,
    });
    fireEvent.click(filterButton);

    // Click 'eBill' channel button inside the popup
    const ebillButton = screen.getByRole("button", { name: "ebill" });
    fireEvent.click(ebillButton);

    // Verify onFilterChange.setChannel has NOT been called yet
    expect(mockSetChannel).not.toHaveBeenCalled();
    expect(mockSetStatus).not.toHaveBeenCalled();

    // Click the update button
    const updateButton = screen.getByRole("button", { name: "update" });
    fireEvent.click(updateButton);

    // Now onFilterChange should have been called
    expect(mockSetChannel).toHaveBeenCalledWith("eBill");
    expect(mockSetStatus).toHaveBeenCalledWith("All");
  });
});

describe("Helper functions", () => {
  it("getPresetDateRange formats dates correctly", () => {
    const todayStr = getPresetDateRange("Today");
    expect(todayStr).toContain(" - "); // Expect a range

    const monthStr = getPresetDateRange("Last Month");
    expect(monthStr).toContain(" - ");
  });
});
