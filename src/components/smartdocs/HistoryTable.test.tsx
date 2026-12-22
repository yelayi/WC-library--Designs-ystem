import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import "@testing-library/jest-dom";
import { HistoryTable } from "./HistoryTable";
import { HistoryRecord } from "./types";

vi.mock("../../language/LanguageContext", () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, any>) => {
      if (params) {
        let res = key;
        Object.entries(params).forEach(([k, v]) => {
          res = res.replace(`{${k}}`, String(v));
        });
        return res;
      }
      return key;
    },
    language: "en",
    setLanguage: vi.fn(),
  }),
}));

vi.mock("../../utils/dateUtils", () => ({
  formatDateTime: (val: any) => String(val || ""),
}));

describe("HistoryTable Component", () => {
  const mockOnSelectRecord = vi.fn();
  const mockOnPageChange = vi.fn();

  const mockRecords: HistoryRecord[] = [
    {
      id: "rec-1",
      documentId: "doc-100",
      documentNumber: "INV-2026-001",
      docType: "Invoice",
      action: "APPROVED",
      performedBy: "Alice Smith",
      userRole: "Reviewer",
      timestamp: "2026-03-10T10:00:00Z",
      details: "Approved invoice without changes",
    },
    {
      id: "rec-2",
      documentId: "doc-101",
      documentNumber: "ORD-2026-005",
      docType: "Order",
      action: "REJECTED",
      performedBy: "Bob Jones",
      userRole: "Manager",
      timestamp: "2026-03-11T12:30:00Z",
      details: "Rejected due to price mismatch",
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders loading state", () => {
    render(<HistoryTable historyRecords={[]} isLoading={true} />);
    expect(screen.getByText("smartdocs_loading_history")).toBeInTheDocument();
  });

  it("renders list of history records and handles record click", () => {
    render(
      <HistoryTable
        historyRecords={mockRecords}
        onSelectRecord={mockOnSelectRecord}
      />,
    );

    expect(screen.getByText("INV-2026-001")).toBeInTheDocument();
    expect(screen.getByText("Alice Smith")).toBeInTheDocument();
    expect(screen.getByText("ORD-2026-005")).toBeInTheDocument();
    expect(screen.getByText("Bob Jones")).toBeInTheDocument();

    fireEvent.click(screen.getByText("INV-2026-001"));
    expect(mockOnSelectRecord).toHaveBeenCalledWith(mockRecords[0]);
  });

  it("filters history records by search term input", () => {
    render(<HistoryTable historyRecords={mockRecords} />);

    const searchInput = screen.getByPlaceholderText(
      "smartdocs_search_history_ph",
    );
    fireEvent.change(searchInput, { target: { value: "ORD-2026" } });

    expect(screen.queryByText("INV-2026-001")).not.toBeInTheDocument();
    expect(screen.getByText("ORD-2026-005")).toBeInTheDocument();
  });

  it("filters history records by action dropdown", () => {
    render(<HistoryTable historyRecords={mockRecords} />);

    const actionSelect = screen.getByRole("combobox");
    fireEvent.change(actionSelect, { target: { value: "REJECTED" } });

    expect(screen.queryByText("INV-2026-001")).not.toBeInTheDocument();
    expect(screen.getByText("ORD-2026-005")).toBeInTheDocument();
  });

  it("displays empty message when no records match filter", () => {
    render(<HistoryTable historyRecords={mockRecords} />);

    const searchInput = screen.getByPlaceholderText(
      "smartdocs_search_history_ph",
    );
    fireEvent.change(searchInput, { target: { value: "NonExistentDoc" } });

    expect(
      screen.getByText("smartdocs_no_history_records"),
    ).toBeInTheDocument();
  });

  it("handles external pagination props", () => {
    render(
      <HistoryTable
        historyRecords={mockRecords}
        currentPage={1}
        totalPages={4}
        totalRecords={40}
        onPageChange={mockOnPageChange}
      />,
    );

    expect(
      screen.getByText(/smartdocs_showing_pagination/),
    ).toBeInTheDocument();
  });
});
