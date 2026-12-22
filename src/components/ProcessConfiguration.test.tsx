import React from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
} from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, afterEach, Mock } from "vitest";
import "@testing-library/jest-dom";
import ProcessConfiguration from "./ProcessConfiguration";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "./ToastContext";
import {
  getDocumentTypes,
  getDocumentFormats,
  getEncodings,
  getProcessConfigs,
  createProcessConfig,
  updateProcessConfig,
} from "../services/processConfig";

vi.mock("../contexts/AuthContext", () => ({
  useAuth: vi.fn(),
}));

vi.mock("./ToastContext", () => ({
  useToast: vi.fn(() => ({ error: vi.fn(), success: vi.fn() })),
}));

vi.mock("../services/processConfig", () => ({
  getDocumentTypes: vi.fn(),
  getDocumentFormats: vi.fn(),
  getEncodings: vi.fn(),
  getProcessConfigs: vi.fn(),
  createProcessConfig: vi.fn(),
  updateProcessConfig: vi.fn(),
}));

vi.mock("./UI", async (importOriginal: any) => {
  const actual = await importOriginal();
  return {
    ...actual,
    CustomSelect: ({ placeholder, onSelect, options, value }: any) => (
      <select
        data-testid={`select-${placeholder}`}
        value={value || ""}
        onChange={(e) => onSelect(e.target.value)}
      >
        <option value="">{placeholder}</option>
        {options.map((opt: string) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    ),
  };
});

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({ t: (key: string) => key, language: "en" })),
}));

describe("ProcessConfiguration Component", () => {
  const mockToast = { error: vi.fn(), success: vi.fn() };
  const mockOnCancel = vi.fn();
  const mockOnFinish = vi.fn();

  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("crypto", {
      randomUUID: () => Math.random().toString(36).substring(7),
    });
    (useAuth as Mock).mockReturnValue({
      loginType: "admin",
      can: vi.fn().mockReturnValue(true),
    });
    (useToast as Mock).mockReturnValue(mockToast);

    (getDocumentTypes as Mock).mockResolvedValue({
      data: { data: [{ id: 1, code: "INVOICE" }] },
    });
    (getDocumentFormats as Mock).mockResolvedValue({
      data: {
        data: [
          { id: 10, code: "PDF" },
          { id: 11, code: "ZUGFeRD" },
        ],
      },
    });
    (getEncodings as Mock).mockResolvedValue({
      data: { data: [{ id: 100, code: "UTF-8" }] },
    });
    (getProcessConfigs as Mock).mockResolvedValue({
      data: { data: [] },
      status: 200,
    });
  });

  const baseProps = {
    entityId: "ent-1",
    onCancel: mockOnCancel,
    onFinish: mockOnFinish,
  };

  it("renders and fetches initial data", async () => {
    render(<ProcessConfiguration {...baseProps} />);

    await waitFor(() => {
      expect(getDocumentTypes).toHaveBeenCalled();
      expect(getDocumentFormats).toHaveBeenCalled();
      expect(getProcessConfigs).toHaveBeenCalledWith("ent-1");
    });

    // Should default to INVOICE document type
    expect(screen.getByText("INVOICE")).toBeInTheDocument();
  });

  it("populates form with existing config data", async () => {
    (getProcessConfigs as Mock).mockResolvedValueOnce({
      status: 200,
      data: {
        data: [
          {
            id: "config-1",
            direction: "outbound",
            mdm_document_type_id: 1,
            extra_config: [
              {
                mdm_document_format_id: 10,
                mdm_encoding_id: 100,
                pdf_handling: { pdf_embeded: { enabled: true } },
              },
            ],
          },
        ],
      },
    });

    render(<ProcessConfiguration {...baseProps} />);

    await waitFor(() => {
      expect(screen.getByTestId("select-select_format")).toHaveValue("PDF");
      expect(screen.getByTestId("select-select_encoding")).toHaveValue("UTF-8");
    });
  });

  it("adds and removes format rows", async () => {
    render(<ProcessConfiguration {...baseProps} />);

    await waitFor(() => {
      expect(screen.getByText("INVOICE")).toBeInTheDocument();
      expect(
        screen.getAllByText(/format_label/, { selector: "label" }),
      ).toHaveLength(1);
    });

    // Add format
    fireEvent.click(screen.getByRole("button", { name: "add_format" }));

    await waitFor(() => {
      expect(
        screen.getAllByText(/format_label/, { selector: "label" }),
      ).toHaveLength(2);
    });

    // Remove second format (the newly added one)
    const removeButtons = screen.getAllByRole("button", {
      name: "remove_format",
    });
    fireEvent.click(removeButtons[1]);

    await waitFor(() => {
      expect(
        screen.getAllByText(/format_label/, { selector: "label" }),
      ).toHaveLength(1);
    });
  });

  it("calls createProcessConfig on save when no config exists", async () => {
    render(<ProcessConfiguration {...baseProps} />);

    await waitFor(() => {
      expect(screen.getByText("INVOICE")).toBeInTheDocument();
    });

    // Mock setting the format to bypass validation
    const formatSelect = screen.getByTestId("select-select_format");
    fireEvent.change(formatSelect, { target: { value: "PDF" } });

    const encodingSelect = screen.getByTestId("select-select_encoding");
    fireEvent.change(encodingSelect, { target: { value: "UTF-8" } });

    fireEvent.click(screen.getByText("customer_pdf_normal"));

    fireEvent.click(screen.getByRole("button", { name: "save_changes" }));

    await waitFor(() => {
      expect(createProcessConfig).toHaveBeenCalledWith(
        expect.objectContaining({
          mdm_entity_id: "ent-1",
          direction: "inbound",
          extra_config: expect.arrayContaining([
            expect.objectContaining({
              mdm_document_format_id: 10,
              mdm_encoding_id: 100,
            }),
          ]),
        }),
      );
      expect(mockToast.success).toHaveBeenCalledWith(
        "process_config_created_successfully",
      );
    });
  });
});
