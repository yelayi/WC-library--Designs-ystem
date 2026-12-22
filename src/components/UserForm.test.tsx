import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, Mock } from "vitest";
import "@testing-library/jest-dom";
import UserForm from "./UserForm";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "./ToastContext";
import { addEntityUser, updateEntityUser } from "../services/cdm";
import { AxiosError, AxiosHeaders } from "axios";

vi.mock("../contexts/AuthContext", () => ({
  useAuth: vi.fn(),
}));

vi.mock("./ToastContext", () => ({
  useToast: vi.fn(() => ({ error: vi.fn(), success: vi.fn() })),
}));

vi.mock("../services/cdm", () => ({
  addEntityUser: vi.fn(),
  updateEntityUser: vi.fn(),
}));

// Mock UI components
vi.mock("./UI", async (importOriginal: any) => {
  const actual = await importOriginal();
  return {
    ...actual,
    Input: ({
      label,
      value,
      onChange,
      placeholder,
      disabled,
      error,
      readOnly,
    }: any) => (
      <div>
        <label>{label}</label>
        <input
          data-testid={`input-${label}`}
          value={value || ""}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
        />
        {error && <span data-testid={`error-${label}`}>{error}</span>}
      </div>
    ),
    Select: ({ label, value, onChange, options, disabled, error }: any) => (
      <div>
        <label>{label}</label>
        <select
          data-testid={`select-${label}`}
          value={value || ""}
          onChange={onChange}
          disabled={disabled}
        >
          {options.map((opt: any) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && <span data-testid={`error-${label}`}>{error}</span>}
      </div>
    ),
    Toggle: ({ label, enabled, onChange, disabled }: any) => (
      <div>
        <label>{label}</label>
        <input
          type="checkbox"
          data-testid={`toggle-${label}`}
          checked={enabled}
          onChange={(e) => onChange(null, e.target.checked)}
          disabled={disabled}
        />
      </div>
    ),
  };
});

describe("UserForm Component", () => {
  const mockToast = { error: vi.fn(), success: vi.fn() };
  const mockOnSuccess = vi.fn();
  const mockOnCancel = vi.fn();
  const mockTranslate = vi.fn((key: string) => key);

  const baseProps = {
    isUserEditMode: false,
    companyId: "company-123",
    onSuccess: mockOnSuccess,
    onCancel: mockOnCancel,
    t: mockTranslate,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useAuth as Mock).mockReturnValue({
      loginType: "admin",
      can: vi.fn().mockReturnValue(true),
    });
    (useToast as Mock).mockReturnValue(mockToast);
  });

  it("renders create mode correctly", () => {
    render(<UserForm {...baseProps} />);

    expect(screen.getByText("user_details")).toBeInTheDocument();
    expect(screen.getByTestId("input-first_name")).toBeInTheDocument();
    expect(screen.getByTestId("input-last_name")).toBeInTheDocument();
    expect(screen.getByTestId("input-email_address")).not.toHaveAttribute(
      "readonly",
    );
    expect(
      screen.getByRole("button", { name: "invite_user" }),
    ).toBeInTheDocument();
  });

  it("renders edit mode with initial data", () => {
    const editProps = {
      ...baseProps,
      isUserEditMode: true,
      userId: "user-1",
      initialData: {
        firstName: "Jane",
        lastName: "Doe",
        email: "jane.doe@example.com",
        role: "Accountant" as const,
        status: "Active" as const,
        authorizedChannels: [],
      },
    };

    render(<UserForm {...editProps} />);

    expect(screen.getByTestId("input-first_name")).toHaveValue("Jane");
    expect(screen.getByTestId("input-last_name")).toHaveValue("Doe");

    const emailInput = screen.getByTestId("input-email_address");
    expect(emailInput).toHaveValue("jane.doe@example.com");
    expect(emailInput).toHaveAttribute("readonly");

    expect(screen.getByTestId("select-role")).toHaveValue("Accountant");
    expect(
      screen.getByRole("button", { name: "update_user" }),
    ).toBeInTheDocument();
  });

  it("enables save button when changes are made in edit mode", () => {
    const editProps = {
      ...baseProps,
      isUserEditMode: true,
      userId: "user-1",
      initialData: {
        firstName: "Jane",
        lastName: "Doe",
        email: "jane.doe@example.com",
        role: "Accountant" as const,
        status: "Active" as const,
        authorizedChannels: [],
      },
    };

    render(<UserForm {...editProps} />);

    const saveBtn = screen.getByRole("button", { name: "update_user" });
    expect(saveBtn).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("input-first_name"), {
      target: { value: "Janet" },
    });

    expect(saveBtn).not.toBeDisabled();
  });

  it("validates fields before saving in create mode", async () => {
    render(<UserForm {...baseProps} />);

    // Attempt to save without filling fields
    fireEvent.click(screen.getByRole("button", { name: "invite_user" }));

    await waitFor(() => {
      // Assuming validateSchema returns errors for missing required fields
      expect(addEntityUser).not.toHaveBeenCalled();
    });
  });

  it("successfully creates a new user", async () => {
    (addEntityUser as Mock).mockResolvedValue({});
    render(<UserForm {...baseProps} />);

    fireEvent.change(screen.getByTestId("input-first_name"), {
      target: { value: "John" },
    });
    fireEvent.change(screen.getByTestId("input-last_name"), {
      target: { value: "Smith" },
    });
    fireEvent.change(screen.getByTestId("input-email_address"), {
      target: { value: "john.smith@example.com" },
    });
    fireEvent.change(screen.getByTestId("select-role"), {
      target: { value: "Administrator" },
    });

    fireEvent.click(screen.getByRole("button", { name: "invite_user" }));

    await waitFor(() => {
      expect(addEntityUser).toHaveBeenCalledWith(
        "company-123",
        expect.objectContaining({
          firstName: "John",
          lastName: "Smith",
          email: "john.smith@example.com",
          role: "Administrator",
        }),
      );
      expect(mockToast.success).toHaveBeenCalledWith(
        "user_created_successfully",
      );
      expect(mockOnSuccess).toHaveBeenCalled();
    });
  });

  it("successfully updates an existing user", async () => {
    (updateEntityUser as Mock).mockResolvedValue({});
    const editProps = {
      ...baseProps,
      isUserEditMode: true,
      userId: "user-1",
      initialData: {
        firstName: "Jane",
        lastName: "Doe",
        email: "jane.doe@example.com",
        role: "Accountant" as const,
        status: "Active" as const,
        authorizedChannels: [],
      },
    };

    render(<UserForm {...editProps} />);

    fireEvent.change(screen.getByTestId("input-first_name"), {
      target: { value: "Janet" },
    });
    fireEvent.click(screen.getByRole("button", { name: "update_user" }));

    await waitFor(() => {
      expect(updateEntityUser).toHaveBeenCalledWith(
        "company-123",
        "user-1",
        expect.objectContaining({
          firstName: "Janet",
        }),
      );
      expect(mockToast.success).toHaveBeenCalledWith(
        "user_updated_successfully",
      );
      expect(mockOnSuccess).toHaveBeenCalled();
    });
  });

  it("handles api error and shows toast", async () => {
    const errorResponse = new AxiosError("Network Error");
    errorResponse.response = {
      data: { message: "email_already_exists" },
      status: 400,
      statusText: "Bad Request",
      headers: {},
      config: { headers: new AxiosHeaders() },
    };
    (addEntityUser as Mock).mockRejectedValue(errorResponse);

    render(<UserForm {...baseProps} />);

    fireEvent.change(screen.getByTestId("input-first_name"), {
      target: { value: "John" },
    });
    fireEvent.change(screen.getByTestId("input-last_name"), {
      target: { value: "Smith" },
    });
    fireEvent.change(screen.getByTestId("input-email_address"), {
      target: { value: "john.smith@example.com" },
    });
    fireEvent.change(screen.getByTestId("select-role"), {
      target: { value: "Administrator" },
    });

    fireEvent.click(screen.getByRole("button", { name: "invite_user" }));

    await waitFor(() => {
      expect(addEntityUser).toHaveBeenCalled();
      expect(mockToast.error).toHaveBeenCalledWith("email_already_exists");
    });
  });

  it("calls onCancel when cancel button is clicked", () => {
    render(<UserForm {...baseProps} />);
    fireEvent.click(screen.getByRole("button", { name: "cancel" }));
    expect(mockOnCancel).toHaveBeenCalled();
  });
});
