import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import "@testing-library/jest-dom";
import { DocumentPreviewForm } from "./DocumentPreviewForm";
import { OCRDocument } from "./types";

vi.mock("../../language/LanguageContext", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe("DocumentPreviewForm Component", () => {
  const mockDoc: OCRDocument = {
    id: "doc-123",
    vendorName: "Global Tech",
    uploadDate: "2026-02-01",
    pageCount: 1,
    status: "Pending",
    fields: {
      invoice_number: {
        id: "invoice_number",
        label: "Invoice Number",
        value: "INV-999",
        confidence: 95,
        isEdited: false,
        type: "text",
      },
    },
  };

  const mockSchema = {
    categories: [
      {
        name: "General Info",
        fields: [
          {
            id: "invoice_number",
            label: "Invoice Number",
            type: "text",
          },
        ],
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSchema,
    } as Response);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches schema and renders fields", async () => {
    render(<DocumentPreviewForm document={mockDoc} />);

    await waitFor(() => {
      expect(screen.getByText("General Info")).toBeInTheDocument();
    });

    expect(screen.getByDisplayValue("INV-999")).toBeInTheDocument();
    expect(screen.getByText("95%")).toBeInTheDocument();
  });

  it("allows field editing and calling onSave on submit", async () => {
    const mockOnSave = vi.fn();
    render(<DocumentPreviewForm document={mockDoc} onSave={mockOnSave} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("INV-999")).toBeInTheDocument();
    });

    const input = screen.getByDisplayValue("INV-999");
    fireEvent.change(input, { target: { value: "INV-1000" } });

    const saveBtn = screen.getByText("smartdocs_save_field_changes");
    fireEvent.click(saveBtn);

    expect(mockOnSave).toHaveBeenCalledWith(
      expect.objectContaining({
        fields: expect.objectContaining({
          invoice_number: expect.objectContaining({
            value: "INV-1000",
            isEdited: true,
          }),
        }),
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("smartdocs_saved")).toBeInTheDocument();
    });
  });

  it("triggers onApprove and onReject callbacks", async () => {
    const mockOnApprove = vi.fn();
    const mockOnReject = vi.fn();

    render(
      <DocumentPreviewForm
        document={mockDoc}
        onApprove={mockOnApprove}
        onReject={mockOnReject}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("smartdocs_approve")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("smartdocs_approve"));
    expect(mockOnApprove).toHaveBeenCalledWith("doc-123");

    fireEvent.click(screen.getByText("smartdocs_reject"));
    expect(mockOnReject).toHaveBeenCalledWith("doc-123");
  });

  it("renders disabled controls when isReadOnly is true", async () => {
    render(<DocumentPreviewForm document={mockDoc} isReadOnly={true} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("INV-999")).toBeDisabled();
    });

    expect(
      screen.queryByText("smartdocs_save_field_changes"),
    ).not.toBeInTheDocument();
  });
});
