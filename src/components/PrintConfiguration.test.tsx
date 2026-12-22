import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, Mock } from "vitest";
import "@testing-library/jest-dom";
import PrintConfiguration from "./PrintConfiguration";
import {
  fetchPrintConfig,
  createPrintConfig,
  updatePrintConfig,
} from "../services/printApi";
import { useAuth } from "../contexts/AuthContext";
import { useThemeStore } from "../theme/useTheme";
import { useToast } from "./ToastContext";

vi.mock("../services/printApi", () => ({
  fetchPrintConfig: vi.fn(),
  createPrintConfig: vi.fn(),
  updatePrintConfig: vi.fn(),
}));

vi.mock("../services/endpoints/service", () => ({
  fetchPartners: vi.fn().mockResolvedValue({
    data: { data: [{ base_settings: {} }] },
  }),
}));

vi.mock("../contexts/AuthContext", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../theme/useTheme", () => ({
  useThemeStore: vi.fn(),
}));

vi.mock("./ToastContext", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({ t: (key: string) => key, language: "en" })),
}));

// Mock FieldRenderer
vi.mock("./FormFileRender", () => ({
  default: ({ fieldKey, config, value, onChange, error }: any) => (
    <div data-testid={`field-${fieldKey}`}>
      <input
        data-testid={`input-${fieldKey}`}
        value={value || ""}
        onChange={(e) => onChange(config.json_path, e.target.value)}
      />
      {error && <span data-testid={`error-${fieldKey}`}>{error}</span>}
    </div>
  ),
}));

describe("PrintConfiguration Component", () => {
  const mockAdminTemplateData = {
    section1: {
      ui_data: {
        ui_title: "section_title",
        is_optional: false,
        fields: [
          {
            field1: {
              templateOptions: {
                label: "Field 1",
                input: "text",
                validation: { required: true },
              },
            },
          },
        ],
      },
      field1: { type: "json", path: "test.field1" },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useAuth as Mock).mockReturnValue({
      loginType: "admin",
      can: vi.fn().mockReturnValue(true),
    });
    (useThemeStore as unknown as Mock).mockReturnValue({
      themeConfig: {
        partner_name: "test-partner",
        companyName: "Test Company",
      },
    });
    (fetchPrintConfig as Mock).mockResolvedValue({ data: { data: [] } });
  });

  const baseProps = {
    isAdmin: true,
    mdm_entity_id: "ent-1",
    mdm_service_id: 1,
    adminTemplateData: mockAdminTemplateData,
    selectedCompnay: {
      template: "test-template",
      company_name: "Test Company",
    },
  };

  it("renders selection view by default", () => {
    render(<PrintConfiguration {...baseProps} />);
    expect(screen.getByText("available_document_layouts")).toBeInTheDocument();
    expect(screen.getByText("invoice")).toBeInTheDocument();
  });

  it("switches to form view when invoice card is clicked", () => {
    render(<PrintConfiguration {...baseProps} />);
    fireEvent.click(screen.getByText("invoice"));
    expect(screen.getByText("print_configuration")).toBeInTheDocument();
    // It should render the field based on the template
    expect(screen.getByTestId("field-field1")).toBeInTheDocument();
  });

  it("fetches existing config and populates form", async () => {
    (fetchPrintConfig as Mock).mockResolvedValue({
      data: {
        data: [
          {
            id: 10,
            settings: { test: { field1: "Loaded Value" } },
          },
        ],
      },
    });

    render(<PrintConfiguration {...baseProps} view="form" />);

    await waitFor(() => {
      const input = screen.getByTestId("input-field1") as HTMLInputElement;
      expect(input.value).toBe("Loaded Value");
    });
  });

  it("shows validation errors when saving with empty required fields", async () => {
    render(<PrintConfiguration {...baseProps} view="form" />);

    // Ensure form is loaded
    await waitFor(() => {
      expect(screen.getByTestId("field-field1")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "save_changes" }));

    await waitFor(() => {
      expect(screen.getByTestId("error-field1")).toBeInTheDocument();
    });
  });

  it("calls createPrintConfig on save", async () => {
    render(<PrintConfiguration {...baseProps} view="form" />);

    await waitFor(() => {
      expect(screen.getByTestId("field-field1")).toBeInTheDocument();
    });

    // Fill input
    fireEvent.change(screen.getByTestId("input-field1"), {
      target: { value: "New Value" },
    });

    (createPrintConfig as Mock).mockResolvedValue({ status: 201 });

    fireEvent.click(screen.getByRole("button", { name: "save_changes" }));

    await waitFor(() => {
      expect(createPrintConfig).toHaveBeenCalledWith(
        expect.objectContaining({
          mdm_entity_id: "ent-1",
          settings: expect.objectContaining({
            test: { field1: "New Value" },
          }),
        }),
      );
    });
  });

  it("calls updatePrintConfig if config already exists", async () => {
    (fetchPrintConfig as Mock).mockResolvedValue({
      data: {
        data: [
          {
            id: 123,
            settings: { test: { field1: "Loaded Value" } },
          },
        ],
      },
    });

    render(<PrintConfiguration {...baseProps} view="form" />);

    await waitFor(() => {
      expect(screen.getByTestId("field-field1")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "update" }));

    await waitFor(() => {
      expect(updatePrintConfig).toHaveBeenCalledWith(
        "123",
        expect.objectContaining({
          settings: expect.objectContaining({
            test: { field1: "Loaded Value" },
          }),
        }),
      );
    });
  });
});
