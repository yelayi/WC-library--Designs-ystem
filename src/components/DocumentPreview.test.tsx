import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import "@testing-library/jest-dom";
import { DocumentPreview } from "./DocumentPreview";
import {
  getTransactionPdf,
  getTransactionXml,
} from "../services/endpoints/txn";

vi.mock("../language/LanguageContext", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("../hooks/useFormatTimestamp", () => ({
  default: () => (ts: string) => ts || "",
}));

vi.mock("../services/endpoints/txn", () => ({
  getTransactionPdf: vi.fn(),
  getTransactionXml: vi.fn(),
}));

const encodeBase64Utf8 = (text: string) => {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
};

describe("DocumentPreview PDF / XML toggle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    if (!URL.createObjectURL) {
      Object.defineProperty(URL, "createObjectURL", {
        writable: true,
        value: vi.fn(() => "blob:mock-url"),
      });
    } else {
      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-url");
    }
    if (!URL.revokeObjectURL) {
      Object.defineProperty(URL, "revokeObjectURL", {
        writable: true,
        value: vi.fn(),
      });
    } else {
      vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    }
  });

  const sampleDoc = {
    id: "txn-1253",
    number: "RE-01253",
    status: "completed",
    transaction_logs: [],
  };

  it("switches to XML Preview, calls getTransactionXml, and displays decoded XML content", async () => {
    const sampleXml =
      '<?xml version="1.0" encoding="UTF-8"?><Invoice><cbc:ID>RE-01253</cbc:ID><cbc:CityName>Zürich</cbc:CityName></Invoice>';

    (getTransactionPdf as any).mockResolvedValueOnce({
      data: {
        pdfs: [{ base64: btoa("%PDF-1.4 mock") }],
      },
    });
    (getTransactionXml as any).mockResolvedValueOnce({
      data: {
        xmls: [
          {
            filename: "RE-01253.xml",
            base64: encodeBase64Utf8(sampleXml),
          },
        ],
      },
    });

    render(
      <DocumentPreview document={sampleDoc} type="INVOICE" onBack={vi.fn()} />,
    );

    expect(getTransactionPdf).toHaveBeenCalledWith("txn-1253");
    expect(getTransactionXml).not.toHaveBeenCalled();

    const xmlTab = screen.getByRole("tab", { name: "XML" });
    fireEvent.click(xmlTab);

    await waitFor(() => {
      expect(getTransactionXml).toHaveBeenCalledWith("txn-1253");
    });

    expect(await screen.findByText("RE-01253.xml")).toBeInTheDocument();
    expect(screen.getByText("Zürich")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "download_xml" }),
    ).toBeInTheDocument();

    // Switching back to PDF and returning to XML reuses loaded XML without re-fetching
    fireEvent.click(screen.getByRole("tab", { name: "PDF" }));
    fireEvent.click(xmlTab);
    expect(getTransactionXml).toHaveBeenCalledTimes(1);
  });

  it("shows fallback message when getTransactionXml returns no XML files", async () => {
    (getTransactionPdf as any).mockResolvedValueOnce({ data: { pdfs: [] } });
    (getTransactionXml as any).mockResolvedValueOnce({ data: { xmls: [] } });

    render(
      <DocumentPreview document={sampleDoc} type="INVOICE" onBack={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole("tab", { name: "XML" }));

    expect(await screen.findByText("no_xml_files_found")).toBeInTheDocument();
  });
});
