import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, Mock } from "vitest";
import "@testing-library/jest-dom";
import { EmailConfiguration } from "./EmailConfiguration";
import { verifyEmailConfig } from "../services/emailApi";
import {
  loadMDMSettings,
  updateMDMSettings,
  createMDMSettings,
} from "../services/services";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "./ToastContext";

// Mock dependencies
vi.mock("react-quill-new", () => ({
  default: (props: any) => (
    <textarea
      data-testid="mock-quill"
      value={props.value || ""}
      onChange={(e) => props.onChange && props.onChange(e.target.value)}
      disabled={props.readOnly}
    />
  ),
}));

vi.mock("../services/emailApi", () => ({
  verifyEmailConfig: vi.fn(),
}));

vi.mock("../services/services", () => ({
  loadMDMSettings: vi.fn(),
  updateMDMSettings: vi.fn(),
  createMDMSettings: vi.fn(),
}));

vi.mock("../contexts/AuthContext", () => ({
  useAuth: vi.fn(),
}));

vi.mock("./ToastContext", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({
    t: (key: string) => key,
  })),
}));

// Mock simple Icons
vi.mock("./Icons", () => ({
  AlertCircle: () => <div data-testid="icon-alert" />,
  Eye: () => <div data-testid="icon-eye" />,
  EyeOff: () => <div data-testid="icon-eye-off" />,
  Check: () => <div data-testid="icon-check" />,
  Info: () => <div data-testid="icon-info" />,
}));

describe("EmailConfiguration Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default auth mock: Admin with permissions
    (useAuth as Mock).mockReturnValue({
      can: vi.fn().mockReturnValue(true),
      loginType: "admin",
    });

    // Default scrollIntoView mock
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  const defaultProps = {
    entityId: "test-entity",
    type: "outbound-email",
    serviceId: "service-1",
    onFinish: vi.fn(),
  };

  const mockExchangeSettings = {
    id: 101,
    service_type: "outbound-email",
    settings: {
      delivery_method: "EXCHANGE",
      exchange_config: {
        host: "exchange.test.com",
        port: "443",
        from_email: "noreply@test.com",
        tenant_id: "tenant-123",
        client_id: "client-123",
        client_secret: "secret-123",
      },
      rate_per_day: "500",
      additional_email: "sender@test.com",
      file_type: "pdf",
    },
  };

  const mockSmtpSettings = {
    id: 102,
    service_type: "outbound-email",
    settings: {
      delivery_method: "SMTP",
      smtp_config: {
        host: "smtp.test.com",
        port: "587",
        login_email: "noreply-smtp@test.com",
        from_email: "noreply-smtp@test.com",
        password: "smtp-password",
        security_protocol: "TLS",
      },
      rate_per_day: "200",
      additional_email: "sender-smtp@test.com",
      file_type: "zugferd",
      email_subject: "Test Subject",
      template_content: "PHA+VGVzdCBDb250ZW50PC9wPg==", // Base64 for <p>Test Content</p>
    },
  };

  it("populates form with EXCHANGE settings from API", async () => {
    (loadMDMSettings as Mock).mockImplementation(() =>
      Promise.resolve({ data: [mockExchangeSettings] }),
    );

    render(<EmailConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("tenant-123")).toBeInTheDocument();
    });

    expect(screen.getByDisplayValue("tenant-123")).toBeInTheDocument();
    expect(screen.getByDisplayValue("500")).toBeInTheDocument(); // emailsPerDay
    expect(screen.getByDisplayValue("sender@test.com")).toBeInTheDocument(); // senderEmail
  });

  it("populates form with SMTP settings from API and allows toggling", async () => {
    (loadMDMSettings as Mock).mockImplementation(() =>
      Promise.resolve({ data: [mockSmtpSettings] }),
    );

    render(<EmailConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("smtp.test.com")).toBeInTheDocument();
      expect(screen.getByDisplayValue("587")).toBeInTheDocument();
      expect(
        screen.getByDisplayValue("noreply-smtp@test.com"),
      ).toBeInTheDocument();
    });

    // Toggle to Exchange
    fireEvent.click(screen.getByText("exchange_server"));

    await waitFor(() => {
      expect(screen.getAllByText(/tenant_id/i)[0]).toBeInTheDocument();
    });
    expect(screen.queryByDisplayValue("smtp.test.com")).not.toBeInTheDocument();
  });

  it("validates connection fields on Verify and verifies successfully", async () => {
    (loadMDMSettings as Mock).mockImplementation(() =>
      Promise.resolve({ data: [mockExchangeSettings] }),
    );
    (verifyEmailConfig as Mock).mockResolvedValue({
      data: { status: "success", message: "Verified!" },
      error: null,
    });

    render(<EmailConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("delivery_method")).toBeInTheDocument();
    });

    const secretInput = document.querySelector(
      'input[type="password"]',
    ) as HTMLInputElement;
    fireEvent.change(secretInput, { target: { value: "secret-123" } });

    // Click verify
    fireEvent.click(screen.getByText("verify_connection"));

    await waitFor(() => {
      expect(verifyEmailConfig).toHaveBeenCalledWith("exchange_check", {
        host: "smtp.office365.com",
        port: 25,
        tenant_id: "tenant-123",
        client_id: "client-123",
        client_secret: "secret-123",
        from_email: "sender@test.com",
      });
      expect(toast.success).toHaveBeenCalledWith("Verified!");
      expect(screen.getByText("verified")).toBeInTheDocument();
    });
  });

  it("prevents saving and shows errors if required fields are empty on verify", async () => {
    (loadMDMSettings as Mock).mockImplementation(() =>
      Promise.resolve({ data: [] }),
    ); // New configuration

    render(<EmailConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("delivery_method")).toBeInTheDocument();
    });

    // Click verify to trigger connection validation on empty required fields
    fireEvent.click(screen.getByText("verify_connection"));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("please_fill_required_fields");
    });

    // All 4 Exchange fields (tenantId, clientId, clientSecret, senderEmail) should display required errors
    expect(screen.getAllByText("required_field")).toHaveLength(4);
    expect(createMDMSettings).not.toHaveBeenCalled();
  });

  it("saves SMTP settings via updateMDMSettings successfully", async () => {
    (loadMDMSettings as Mock).mockImplementation(() =>
      Promise.resolve({ data: [mockSmtpSettings] }),
    );
    (verifyEmailConfig as Mock).mockResolvedValue({
      data: { status: "success", message: "Verified!" },
      error: null,
    });
    (updateMDMSettings as Mock).mockResolvedValue({ success: true });

    render(<EmailConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("smtp.test.com")).toBeInTheDocument();
    });

    // Fill password so SMTP connection verification succeeds
    const passwordInput = document.querySelector(
      'input[type="password"]',
    ) as HTMLInputElement;
    fireEvent.change(passwordInput, { target: { value: "smtp-password" } });

    // Verify connection first so establish_gateway is enabled
    fireEvent.click(screen.getByText("verify_connection"));
    await waitFor(() => {
      expect(verifyEmailConfig).toHaveBeenCalledWith(
        "smtp_check",
        expect.objectContaining({
          host: "smtp.test.com",
          port: "587",
          password: "smtp-password",
        }),
      );
      expect(screen.getByText("verified")).toBeInTheDocument();
    });

    // Change a field
    const emailsPerDayInput = screen.getByDisplayValue("200");
    fireEvent.change(emailsPerDayInput, { target: { value: "300" } });

    // Establish gateway
    fireEvent.click(screen.getByText("establish_gateway"));

    await waitFor(() => {
      expect(updateMDMSettings).toHaveBeenCalledWith(
        102,
        expect.objectContaining({
          delivery_method: "SMTP",
          rate_per_day: "300",
          smtp_config: expect.objectContaining({
            host: "smtp.test.com",
            port: "587",
          }),
        }),
        "service-1",
        "test-entity",
      );
      expect(toast.success).toHaveBeenCalled();
      expect(defaultProps.onFinish).toHaveBeenCalled();
    });
  });

  it("disables inputs and buttons when user lacks permissions", async () => {
    // Override auth mock for this test
    (useAuth as Mock).mockReturnValue({
      can: vi.fn().mockReturnValue(false),
      loginType: "admin",
    });

    (loadMDMSettings as Mock).mockImplementation(() =>
      Promise.resolve({ data: [mockExchangeSettings] }),
    );

    render(<EmailConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("delivery_method")).toBeInTheDocument();
    });

    // Inputs should be disabled
    const tenantInput = screen.getByDisplayValue("tenant-123");
    expect(tenantInput).toBeDisabled();

    // Establish gateway button should not be present
    expect(screen.queryByText("establish_gateway")).not.toBeInTheDocument();
  });

  it("triggers unsaved changes modal on discard when edited and confirms leaving", async () => {
    (loadMDMSettings as Mock).mockImplementation(() =>
      Promise.resolve({ data: [mockExchangeSettings] }),
    );
    const onCancel = vi.fn();
    const onDirtyChange = vi.fn();
    render(
      <EmailConfiguration
        {...defaultProps}
        onCancel={onCancel}
        onDirtyChange={onDirtyChange}
      />,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue("tenant-123")).toBeInTheDocument();
    });

    expect(onDirtyChange).toHaveBeenLastCalledWith(false);

    // Edit tenantId
    const tenantInput = screen.getByDisplayValue("tenant-123");
    fireEvent.change(tenantInput, { target: { value: "updated-tenant" } });

    expect(onDirtyChange).toHaveBeenLastCalledWith(true);

    // Click discard changes
    fireEvent.click(screen.getByText("discard_changes"));

    // Modal should appear
    expect(screen.getByText("unsaved_changes")).toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();

    // Confirm discarding changes
    fireEvent.click(screen.getByText("discard_and_leave"));
    expect(onCancel).toHaveBeenCalled();
  });

  it("handles unsaved changes correctly when API returns empty settings (new service)", async () => {
    (loadMDMSettings as Mock).mockImplementation(() =>
      Promise.resolve({ data: [] }),
    );
    const onCancel = vi.fn();
    const onDirtyChange = vi.fn();
    render(
      <EmailConfiguration
        {...defaultProps}
        onCancel={onCancel}
        onDirtyChange={onDirtyChange}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("delivery_method")).toBeInTheDocument();
    });

    expect(onDirtyChange).toHaveBeenLastCalledWith(false);

    // Type into sender email field
    const senderInputs = screen.getAllByRole("textbox");
    fireEvent.change(senderInputs[0], { target: { value: "test-tenant" } });

    expect(onDirtyChange).toHaveBeenLastCalledWith(true);

    // Discard
    fireEvent.click(screen.getByText("discard_changes"));
    expect(screen.getByText("unsaved_changes")).toBeInTheDocument();

    // Cancel modal - keep editing
    fireEvent.click(screen.getByText("keep_editing"));
    expect(screen.queryByText("unsaved_changes")).not.toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("handles unsaved changes correctly even when API fails with an error", async () => {
    (loadMDMSettings as Mock).mockRejectedValue(
      new Error("500 Internal Server Error"),
    );
    const onCancel = vi.fn();
    const onDirtyChange = vi.fn();
    render(
      <EmailConfiguration
        {...defaultProps}
        onCancel={onCancel}
        onDirtyChange={onDirtyChange}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("delivery_method")).toBeInTheDocument();
    });

    expect(onDirtyChange).toHaveBeenLastCalledWith(false);

    // Type into a field
    const textInputs = screen.getAllByRole("textbox");
    fireEvent.change(textInputs[0], { target: { value: "some-tenant" } });

    expect(onDirtyChange).toHaveBeenLastCalledWith(true);

    // Discard
    fireEvent.click(screen.getByText("discard_changes"));
    expect(screen.getByText("unsaved_changes")).toBeInTheDocument();
  });
});
