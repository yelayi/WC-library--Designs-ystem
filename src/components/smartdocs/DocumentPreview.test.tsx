import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom";
import { DocumentPreview } from "./DocumentPreview";
import { OCRDocument } from "./types";

vi.mock("../../language/LanguageContext", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    language: "en",
  }),
}));

vi.mock("../../utils/dateUtils", () => ({
  formatDate: (val: any) => String(val || ""),
}));

describe("DocumentPreview Component", () => {
  const mockDoc: OCRDocument = {
    id: "doc-101",
    displayId: "INV-2026-001",
    vendorName: "Acme Corp",
    uploadDate: "2026-03-15",
    pageCount: 2,
    status: "Approved",
    net: 500,
    gross: 540.5,
    vat: 40.5,
    lineItems: [
      {
        id: "item-1",
        description: "Software License",
        quantity: 2,
        unitPrice: 250,
        total: 500,
        confidence: 98,
      },
    ],
  };

  it("returns null if doc is null or undefined", () => {
    const { container } = render(<DocumentPreview document={null as any} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders document details, status, vendor, line items, and totals", () => {
    render(<DocumentPreview document={mockDoc} type="INVOICE" />);

    expect(screen.getByText("INV-2026-001")).toBeInTheDocument();
    expect(screen.getByText("Approved")).toBeInTheDocument();
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
    expect(screen.getByText("Software License")).toBeInTheDocument();
    expect(screen.getByText("250.00")).toBeInTheDocument();
    expect(screen.getByText("500.00")).toBeInTheDocument();
    expect(screen.getByText("CHF 540.50")).toBeInTheDocument();
  });

  it("calls action callbacks on Back, Download, and Print clicks", () => {
    const mockBack = vi.fn();
    const mockDownload = vi.fn();
    const mockPrint = vi.fn();

    render(
      <DocumentPreview
        document={mockDoc}
        onBack={mockBack}
        onDownload={mockDownload}
        onPrint={mockPrint}
      />,
    );

    fireEvent.click(screen.getByText("smartdocs_back_to_list"));
    expect(mockBack).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("smartdocs_download"));
    expect(mockDownload).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("smartdocs_print"));
    expect(mockPrint).toHaveBeenCalledTimes(1);
  });

  it("renders fallback line item when lineItems is empty", () => {
    const emptyDoc: OCRDocument = {
      ...mockDoc,
      lineItems: [],
    };
    render(<DocumentPreview document={emptyDoc} />);
    expect(screen.getByText("smartdocs_default_line_item")).toBeInTheDocument();
  });
});
