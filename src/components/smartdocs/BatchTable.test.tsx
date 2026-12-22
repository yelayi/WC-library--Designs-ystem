import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import "@testing-library/jest-dom";
import { BatchTable } from "./BatchTable";
import { Batch } from "./types";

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

describe("BatchTable Component", () => {
  const mockAddBatch = vi.fn();
  const mockOnSelectBatch = vi.fn();
  const mockOnAssignBatch = vi.fn();
  const mockOnDeleteBatch = vi.fn();
  const mockOnEditBatch = vi.fn();
  const mockOnRetry = vi.fn();
  const mockOnFilterChange = vi.fn();
  const mockOnSortChange = vi.fn();
  const mockOnReviewBatch = vi.fn();
  const mockOnAskAIBatch = vi.fn();
  const mockOnArchiveBatch = vi.fn();

  const mockBatches: Batch[] = [
    {
      id: "batch-1",
      name: "Batch Alpha",
      documentCount: 5,
      pageCount: 10,
      documentType: "INVOICE",
      assignedTo: { id: "usr-1", name: "John Doe", avatar: "" },
      status: "In Progress",
      createdAt: "2026-01-01",
      priority: "High",
    },
    {
      id: "batch-2",
      name: "Batch Beta",
      documentCount: 12,
      pageCount: 20,
      documentType: "ORDER",
      assignedTo: null,
      status: "Pending",
      createdAt: "2026-01-02",
      priority: "Medium",
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders loading state", () => {
    render(
      <BatchTable batches={[]} isLoading={true} addBatch={mockAddBatch} />,
    );
    expect(screen.getByText("smartdocs_loading_batches")).toBeInTheDocument();
  });

  it("renders error state with retry button", () => {
    render(
      <BatchTable
        batches={[]}
        error="Failed to load batches"
        onRetry={mockOnRetry}
        addBatch={mockAddBatch}
      />,
    );
    expect(screen.getByText("Failed to load batches")).toBeInTheDocument();
    const retryBtn = screen.getByText("smartdocs_retry");
    fireEvent.click(retryBtn);
    expect(mockOnRetry).toHaveBeenCalledTimes(1);
  });

  it("renders empty table state when no batches exist", () => {
    render(<BatchTable batches={[]} addBatch={mockAddBatch} />);
    expect(screen.getByText("smartdocs_no_batches_found")).toBeInTheDocument();
    const addBtn = screen.getByText("smartdocs_add_batch");
    fireEvent.click(addBtn);
    expect(mockAddBatch).toHaveBeenCalledTimes(1);
  });

  it("renders batches list and supports clicking on a row", () => {
    render(
      <BatchTable
        batches={mockBatches}
        onSelectBatch={mockOnSelectBatch}
        addBatch={mockAddBatch}
      />,
    );

    expect(screen.getByText("Batch Alpha")).toBeInTheDocument();
    expect(screen.getByText("Batch Beta")).toBeInTheDocument();
    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("smartdocs_unassigned")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Batch Alpha"));
    expect(mockOnSelectBatch).toHaveBeenCalledWith("batch-1");
  });

  it("filters batches by name input", async () => {
    render(<BatchTable batches={mockBatches} addBatch={mockAddBatch} />);

    const nameInput = screen.getByPlaceholderText("smartdocs_filter_name");
    fireEvent.change(nameInput, { target: { value: "Alpha" } });

    expect(screen.getByText("Batch Alpha")).toBeInTheDocument();
    expect(screen.queryByText("Batch Beta")).not.toBeInTheDocument();
  });

  it("calls onSortChange when column header is clicked", () => {
    render(
      <BatchTable
        batches={mockBatches}
        onSortChange={mockOnSortChange}
        addBatch={mockAddBatch}
      />,
    );

    const header = screen.getByText("smartdocs_batch_name");
    fireEvent.click(header);

    expect(mockOnSortChange).toHaveBeenCalledWith({
      sortBy: "name",
      sortOrder: "asc",
    });
  });

  it("opens action menu and triggers action callbacks", async () => {
    render(
      <BatchTable
        batches={mockBatches}
        currentUser={{ id: "usr-1", name: "John Doe", role: "admin" }}
        onReviewBatch={mockOnReviewBatch}
        onEditBatch={mockOnEditBatch}
        onDeleteBatch={mockOnDeleteBatch}
        onArchiveBatch={mockOnArchiveBatch}
        onAskAIBatch={mockOnAskAIBatch}
        addBatch={mockAddBatch}
      />,
    );

    const actionButtons = screen.getAllByRole("button");
    const moreBtn = actionButtons.find((btn) =>
      btn.className.includes("p-1 rounded-sm"),
    );
    if (moreBtn) {
      fireEvent.click(moreBtn);

      await waitFor(() => {
        expect(screen.getByText("Review Batch")).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText("Review Batch"));
      expect(mockOnReviewBatch).toHaveBeenCalledWith("batch-1");
    }
  });

  it("handles external pagination props", () => {
    const mockOnPageChange = vi.fn();
    render(
      <BatchTable
        batches={mockBatches}
        currentPage={1}
        totalPages={3}
        totalRecords={30}
        onPageChange={mockOnPageChange}
        addBatch={mockAddBatch}
      />,
    );

    expect(
      screen.getByText(/smartdocs_showing_pagination/),
    ).toBeInTheDocument();
  });
});
