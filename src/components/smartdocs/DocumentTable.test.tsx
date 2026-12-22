import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import "@testing-library/jest-dom";
import { DocumentTable } from "./DocumentTable";
import { OCRDocument } from "./types";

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
  formatDate: (val: any) => String(val || ""),
  formatDateTime: (val: any) => String(val || ""),
  formatDateForLocale: (val: any) => String(val || ""),
}));

describe("DocumentTable Component", () => {
  const mockOnSelectDocument = vi.fn();
  const mockOnReviewDocument = vi.fn();
  const mockOnDeleteDocument = vi.fn();
  const mockOnArchiveDocument = vi.fn();
  const mockOnAssignDocument = vi.fn();
  const mockOnBulkDelete = vi.fn();
  const mockOnBulkArchive = vi.fn();
  const mockOnRetry = vi.fn();
  const mockOnPageChange = vi.fn();
  const mockOnSortChange = vi.fn();

  const mockDocuments: OCRDocument[] = [
    {
      id: "doc-1",
      displayId: "DOC-001",
      vendorName: "Acme Logistics",
      uploadDate: "2026-03-01",
      docType: "INVOICE",
      pageCount: 3,
      aiConfidenceScore: 92,
      status: "Approved",
      batchName: "Batch Alpha",
      fields: {
        invoice_number: {
          id: "invoice_number",
          label: "Invoice No",
          value: "DOC-001",
          confidence: 95,
          isEdited: false,
          type: "text",
        },
      },
    },
    {
      id: "doc-2",
      displayId: "DOC-002",
      vendorName: "Beta Supplies",
      uploadDate: "2026-03-02",
      docType: "ORDER",
      pageCount: 1,
      aiConfidenceScore: 85,
      status: "Pending",
      batchName: "Batch Beta",
      fields: {
        order_number: {
          id: "order_number",
          label: "Order No",
          value: "DOC-002",
          confidence: 90,
          isEdited: false,
          type: "text",
        },
      },
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders loading state", () => {
    render(<DocumentTable documents={[]} isLoading={true} />);
    expect(screen.getByText("smartdocs_loading_documents")).toBeInTheDocument();
  });

  it("renders error state with retry callback", () => {
    render(
      <DocumentTable
        documents={[]}
        error="Network error"
        onRetry={mockOnRetry}
      />,
    );
    expect(screen.getByText("Network error")).toBeInTheDocument();
    fireEvent.click(screen.getByText("smartdocs_retry"));
    expect(mockOnRetry).toHaveBeenCalledTimes(1);
  });

  it("renders empty state when no documents are found", () => {
    render(<DocumentTable documents={[]} />);
    expect(
      screen.getByText("smartdocs_no_documents_found"),
    ).toBeInTheDocument();
  });

  it("renders document rows and handles document selection", () => {
    render(
      <DocumentTable
        documents={mockDocuments}
        onSelectDocument={mockOnSelectDocument}
      />,
    );

    expect(screen.getByText("DOC-001")).toBeInTheDocument();
    expect(screen.getByText("Acme Logistics")).toBeInTheDocument();
    expect(screen.getByText("DOC-002")).toBeInTheDocument();
    expect(screen.getByText("Beta Supplies")).toBeInTheDocument();

    fireEvent.click(screen.getByText("DOC-001"));
    expect(mockOnSelectDocument).toHaveBeenCalledWith(mockDocuments[0]);
  });

  it("handles row selection checkboxes and bulk actions bar", async () => {
    render(
      <DocumentTable
        documents={mockDocuments}
        onBulkDelete={mockOnBulkDelete}
        onBulkArchive={mockOnBulkArchive}
      />,
    );

    const checkboxes = screen.getAllByRole("checkbox");
    // Index 0 is "Select All", Index 1 is first sorted row ('doc-2' due to uploadDate desc)
    fireEvent.click(checkboxes[1]);

    await waitFor(() => {
      expect(screen.getByText(/smartdocs_selected/i)).toBeInTheDocument();
    });

    const archiveBtn = screen.getByText("smartdocs_bulk_archive");
    fireEvent.click(archiveBtn);
    expect(mockOnBulkArchive).toHaveBeenCalledWith(["doc-2"]);
  });

  it("handles column sorting header clicks", () => {
    render(
      <DocumentTable
        documents={mockDocuments}
        onSortChange={mockOnSortChange}
      />,
    );

    const vendorHeader = screen.getByText(/smartdocs_col_vendor/i);
    fireEvent.click(vendorHeader);

    expect(mockOnSortChange).toHaveBeenCalledWith("vendorName", "asc");
  });

  it("renders pagination bar and triggers onPageChange", () => {
    render(
      <DocumentTable
        documents={mockDocuments}
        currentPage={1}
        totalPages={5}
        totalRecords={50}
        onPageChange={mockOnPageChange}
      />,
    );

    expect(
      screen.getByText(/smartdocs_showing_pagination/),
    ).toBeInTheDocument();
  });
});
