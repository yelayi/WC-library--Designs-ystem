import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, Mock } from "vitest";
import "@testing-library/jest-dom";
import InvoiceTable, {
  mapTransactionStatus,
  renderStatusBadge,
} from "./InvoiceTable";
import apiClient from "../services/api";
import { sendFileForTransaction } from "../services/filegrab";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "./ToastContext";
import { getTransactionStatus } from "../services/endpoints/txn";

vi.mock("../services/api", () => ({
  default: { get: vi.fn() },
}));

vi.mock("../services/filegrab", () => ({
  sendFileForTransaction: vi.fn(),
}));

vi.mock("../services/endpoints/txn", () => ({
  getTransactionStatus: vi.fn().mockResolvedValue({ data: [] }),
}));

vi.mock("../contexts/AuthContext", () => ({
  useAuth: vi.fn(),
}));

vi.mock("./ToastContext", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
  useToast: vi.fn(() => ({ success: vi.fn(), error: vi.fn() })),
}));

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({ t: (key: string) => key, language: "en" })),
}));

vi.mock("./Icons", () => ({
  Send: () => <div data-testid="icon-send" />,
  RefreshCw: () => <div data-testid="icon-refresh" />,
  AlertCircle: () => <div data-testid="icon-alert" />,
  Check: () => <div data-testid="icon-check" />,
  Search: () => <div data-testid="icon-search" />,
  SlidersHorizontal: () => <div data-testid="icon-sliders" />,
  ArrowUpRight: () => <div data-testid="icon-arrow" />,
  ChevronLeft: () => <div data-testid="icon-chevron-left" />,
  ChevronRight: () => <div data-testid="icon-chevron-right" />,
  ChevronDown: () => <div data-testid="icon-chevron-down" />,
}));

describe("InvoiceTable Component", () => {
  const mockInvoiceData = {
    data: [
      {
        id: "txn-1",
        payload_reference: {
          fileMetadata: {
            documentNumber: "DOC-001",
            documentType: "Advice",
            fileName: "Invoice DOC-001",
          },
          amount: 1000,
        },
        sender_info: { company_name: "Acme Corp" },
        status: "draft",
        service_name: "email",
        created_at: "2026-03-01T10:00:00Z",
      },
      {
        id: "txn-2",
        payload_reference: {
          fileMetadata: {
            documentNumber: "DOC-002",
            fileName: "Invoice DOC-002",
          },
          amount: 500,
        },
        sender_info: { company_name: "Beta Corp" },
        status: "completed",
        service_name: "ebill",
        created_at: "2026-03-02T10:00:00Z",
      },
    ],
    pagination: { total: 2, total_pages: 1 },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useAuth as Mock).mockReturnValue({
      loginType: "admin",
      can: vi.fn().mockReturnValue(true),
    });
    (apiClient.get as Mock).mockResolvedValue({ data: mockInvoiceData });
    (getTransactionStatus as Mock).mockResolvedValue({ data: [] });
  });

  const defaultProps = { onInvoiceSelect: vi.fn() };

  it("fetches data and renders invoices", async () => {
    render(<InvoiceTable {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("DOC-001")).toBeInTheDocument();
      expect(screen.getByText("DOC-002")).toBeInTheDocument();
    });

    expect(screen.getByText("draft")).toBeInTheDocument();
    expect(screen.getAllByText("completed").length).toBeGreaterThan(0);
  });

  it("toggles selection for draft invoices only", async () => {
    render(<InvoiceTable {...defaultProps} />);
    await waitFor(() =>
      expect(screen.getByText("DOC-001")).toBeInTheDocument(),
    );

    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes[2]).toBeDisabled();

    fireEvent.click(checkboxes[1]);
    expect(checkboxes[1]).toBeChecked();

    fireEvent.click(checkboxes[0]);
  });

  it("initiates send flow for selected drafts", async () => {
    render(<InvoiceTable {...defaultProps} />);
    await waitFor(() =>
      expect(screen.getByText("DOC-001")).toBeInTheDocument(),
    );

    const checkboxes = screen.getAllByRole("checkbox");
    fireEvent.click(checkboxes[1]);

    const sendButton = screen.getByText(/send \(1\)/i);
    fireEvent.click(sendButton);

    expect(screen.getByText("confirm_send")).toBeInTheDocument();

    (sendFileForTransaction as Mock).mockResolvedValue({ status: 200 });
    const confirmButtons = screen.getAllByRole("button", { name: /send/i });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(sendFileForTransaction).toHaveBeenCalledWith(["txn-1"]);
      expect(toast.success).toHaveBeenCalledWith("file_send");
    });
  });

  it("applies filters on tab click", async () => {
    render(<InvoiceTable {...defaultProps} />);
    await waitFor(() =>
      expect(screen.getByText("DOC-001")).toBeInTheDocument(),
    );

    (apiClient.get as Mock).mockClear();

    fireEvent.click(screen.getByRole("button", { name: /email/i }));

    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledWith(
        expect.stringContaining("service_name=email"),
        expect.any(Object),
      );
    });
  });

  it("hides customer column and enables date format change if not admin", async () => {
    (useAuth as Mock).mockReturnValue({
      loginType: "user",
      can: vi.fn().mockReturnValue(true),
    });
    render(<InvoiceTable {...defaultProps} isAdmin={false} />);

    await waitFor(() =>
      expect(screen.getByText("DOC-001")).toBeInTheDocument(),
    );

    expect(screen.queryByText("customer_name")).not.toBeInTheDocument();
    expect(screen.getByText("date")).toBeInTheDocument();
  });

  it("filters transactions using the document_type query parameter", async () => {
    render(<InvoiceTable {...defaultProps} />);

    await waitFor(() =>
      expect(screen.getByText("DOC-001")).toBeInTheDocument(),
    );
    expect(screen.getAllByText("Advice").length).toBeGreaterThan(0);

    (apiClient.get as Mock).mockClear();

    const docTypeSelect = screen.getByLabelText("document_type");
    expect(docTypeSelect).not.toBeDisabled();
    fireEvent.change(docTypeSelect, { target: { value: "CreditNote" } });

    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledWith(
        expect.stringContaining("documentType=CreditNote"),
        expect.any(Object),
      );
    });
  });

  it("hides document_type column for platform admin loginType", async () => {
    (useAuth as Mock).mockReturnValue({
      loginType: "platform",
      can: vi.fn().mockReturnValue(true),
    });

    render(<InvoiceTable {...defaultProps} />);

    await waitFor(() =>
      expect(screen.getByText("DOC-001")).toBeInTheDocument(),
    );

    expect(screen.queryByText("document_type")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("document_type")).not.toBeInTheDocument();
    expect(screen.queryByText("Advice")).not.toBeInTheDocument();
  });

  it("maps 'credit note' to CreditNote and 'invoice' to Bill (and uses translations when available)", async () => {
    (apiClient.get as Mock).mockResolvedValueOnce({
      data: {
        data: [
          {
            id: "txn-cn",
            payload_reference: {
              fileMetadata: {
                documentNumber: "CN-001",
                documentType: "credit note",
              },
              amount: 100,
            },
            sender_info: { company_name: "Acme Corp" },
            status: "completed",
            service_name: "ebill",
            created_at: "2026-03-01T10:00:00Z",
          },
          {
            id: "txn-inv",
            payload_reference: {
              fileMetadata: {
                documentNumber: "INV-001",
                documentType: "invoice",
              },
              amount: 200,
            },
            sender_info: { company_name: "Beta Corp" },
            status: "completed",
            service_name: "email",
            created_at: "2026-03-02T10:00:00Z",
          },
        ],
        pagination: { total: 2, total_pages: 1 },
      },
    });

    render(<InvoiceTable {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("CN-001")).toBeInTheDocument();
      expect(screen.getByText("INV-001")).toBeInTheDocument();
    });

    expect(screen.getAllByText("CreditNote").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Bill").length).toBeGreaterThan(0);
  });
});

describe("Helper functions", () => {
  it("mapTransactionStatus maps strings correctly", () => {
    expect(mapTransactionStatus("Success")).toBe("completed");
    expect(mapTransactionStatus("sending")).toBe("processing");
    expect(mapTransactionStatus("FAILED")).toBe("error");
    expect(mapTransactionStatus("Unknown")).toBe("draft");
  });

  it("renderStatusBadge renders without crashing", () => {
    const t = (k: string) => k;
    const badge = renderStatusBadge("completed", t);
    expect(badge).not.toBeNull();
  });
});
