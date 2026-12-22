import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, Mock } from "vitest";
import "@testing-library/jest-dom";
import { EmailInboundConfiguration } from "./EmailInboundConfiguration";
import {
  loadChannelSettings,
  updateChannelSettings,
  createChannelSettings,
} from "../services/services";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "./ToastContext";

// Mock dependencies
vi.mock("../services/services", () => ({
  loadChannelSettings: vi.fn(),
  updateChannelSettings: vi.fn(),
  createChannelSettings: vi.fn(),
}));

vi.mock("../contexts/AuthContext", () => ({
  useAuth: vi.fn(),
}));

vi.mock("./ToastContext", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
  useToast: vi.fn(() => ({
    success: vi.fn(),
    error: vi.fn(),
  })),
}));

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({
    t: (key: string) => key,
  })),
}));

// Mock simple Icons and Modal
vi.mock("./Icons", () => ({
  Info: () => <div data-testid="icon-info" />,
  Mail: () => <div data-testid="icon-mail" />,
  Plus: () => <div data-testid="icon-plus" />,
  Minus: () => <div data-testid="icon-minus" />,
}));

vi.mock("./UI", async () => {
  const actual: any = await vi.importActual("./UI");
  return {
    ...actual,
    Modal: ({ isOpen, onClose, title, children }: any) =>
      isOpen ? (
        <div data-testid="mock-modal">
          <h2>{title}</h2>
          {children}
          <button data-testid="modal-close" onClick={onClose}>
            Close
          </button>
        </div>
      ) : null,
  };
});

describe("EmailInboundConfiguration Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default auth mock: Admin with permissions
    (useAuth as Mock).mockReturnValue({
      can: vi.fn().mockReturnValue(true),
      loginType: "admin",
    });
  });

  const defaultProps = {
    entityId: "test-entity",
    type: "inbound-email",
    mdm_channel_id: 123,
    settings: {},
    onFinish: vi.fn(),
    onSave: vi.fn(),
  };

  const mockChannelData = {
    id: 501,
    channel_name: "inbound-email",
    settings: {
      senderEmails: ["first@test.com", "second@test.com"],
    },
  };

  it("renders loading state initially", () => {
    (loadChannelSettings as Mock).mockReturnValue(new Promise(() => {}));
    render(<EmailInboundConfiguration {...defaultProps} />);
    expect(screen.getByText("loading_data")).toBeInTheDocument();
  });

  it("fetches existing emails and renders them", async () => {
    (loadChannelSettings as Mock).mockResolvedValue({
      data: [mockChannelData],
    });

    render(<EmailInboundConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.queryByText("loading_data")).not.toBeInTheDocument();
    });

    expect(screen.getByDisplayValue("first@test.com")).toBeInTheDocument();
    expect(screen.getByDisplayValue("second@test.com")).toBeInTheDocument();
  });

  it("initializes with a blank email input if no settings exist", async () => {
    (loadChannelSettings as Mock).mockResolvedValue({ data: [] });

    render(<EmailInboundConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.queryByText("loading_data")).not.toBeInTheDocument();
    });

    const inputs = screen.getAllByPlaceholderText("sender_email");
    expect(inputs).toHaveLength(1);
    expect(inputs[0]).toHaveValue("");
  });

  it("adds and removes email inputs correctly", async () => {
    (loadChannelSettings as Mock).mockResolvedValue({ data: [] });

    render(<EmailInboundConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.queryByText("loading_data")).not.toBeInTheDocument();
    });

    // Add a new email input
    const plusButtons = screen.getAllByTestId("icon-plus");
    fireEvent.click(plusButtons[0].parentElement!);

    const inputs = screen.getAllByPlaceholderText("sender_email");
    expect(inputs).toHaveLength(2);

    // Enter a valid email in the first input
    fireEvent.change(inputs[0], { target: { value: "valid@test.com" } });

    // Click minus on the first input (it's valid, so it should open modal)
    const minusButtons = screen.getAllByTestId("icon-minus");
    fireEvent.click(minusButtons[0].parentElement!);

    // Confirm removal in modal
    expect(screen.getByTestId("mock-modal")).toBeInTheDocument();
    fireEvent.click(screen.getByText("delete"));

    // Should be back to 1 input
    const remainingInputs = screen.getAllByPlaceholderText("sender_email");
    expect(remainingInputs).toHaveLength(1);
    expect(remainingInputs[0]).toHaveValue("");
  });

  it("removes invalid empty emails without confirmation modal", async () => {
    (loadChannelSettings as Mock).mockResolvedValue({ data: [] });

    render(<EmailInboundConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.queryByText("loading_data")).not.toBeInTheDocument();
    });

    // Add a new email input (so we have 2 empty inputs)
    const plusButtons = screen.getAllByTestId("icon-plus");
    fireEvent.click(plusButtons[0].parentElement!);

    const inputs = screen.getAllByPlaceholderText("sender_email");
    expect(inputs).toHaveLength(2);

    // Click minus on the empty input
    const minusButtons = screen.getAllByTestId("icon-minus");
    fireEvent.click(minusButtons[0].parentElement!);

    // No modal should appear
    expect(screen.queryByTestId("mock-modal")).not.toBeInTheDocument();

    // Should be back to 1 input
    const remainingInputs = screen.getAllByPlaceholderText("sender_email");
    expect(remainingInputs).toHaveLength(1);
  });

  it("validates emails on save and prevents submission if invalid", async () => {
    (loadChannelSettings as Mock).mockResolvedValue({
      data: [mockChannelData],
    });

    render(<EmailInboundConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.queryByText("loading_data")).not.toBeInTheDocument();
    });

    // Corrupt one email
    const firstInput = screen.getByDisplayValue("first@test.com");
    fireEvent.change(firstInput, { target: { value: "invalid-email" } });

    // Submit
    fireEvent.click(screen.getByText("save_changes"));

    await waitFor(() => {
      // It should display validation error below the input
      expect(screen.getByText("invalid_email_format")).toBeInTheDocument();
    });

    // API shouldn't be called
    expect(updateChannelSettings).not.toHaveBeenCalled();
  });

  it("calls updateChannelSettings when editing existing settings", async () => {
    (loadChannelSettings as Mock).mockResolvedValue({
      data: [mockChannelData],
    });
    (updateChannelSettings as Mock).mockResolvedValue({ success: true });

    render(<EmailInboundConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.queryByText("loading_data")).not.toBeInTheDocument();
    });

    const inputs = screen.getAllByPlaceholderText("sender_email");
    fireEvent.change(inputs[1], { target: { value: "third@test.com" } });

    // Submit
    fireEvent.click(screen.getByText("save_changes"));

    await waitFor(() => {
      expect(updateChannelSettings).toHaveBeenCalledWith(
        501, // internalChannelId
        { senderEmails: ["first@test.com", "third@test.com"] },
        123, // mdm_channel_id
        "test-entity",
      );
      expect(defaultProps.onSave).toHaveBeenCalled();
      expect(defaultProps.onFinish).toHaveBeenCalled();
    });
  });

  it("calls createChannelSettings when creating new settings", async () => {
    (loadChannelSettings as Mock).mockResolvedValue({ data: [] });
    (createChannelSettings as Mock).mockResolvedValue({ success: true });

    render(<EmailInboundConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.queryByText("loading_data")).not.toBeInTheDocument();
    });

    const inputs = screen.getAllByPlaceholderText("sender_email");
    fireEvent.change(inputs[0], { target: { value: "new@test.com" } });

    // Submit
    fireEvent.click(screen.getByText("save_changes"));

    await waitFor(() => {
      expect(createChannelSettings).toHaveBeenCalledWith(
        { senderEmails: ["new@test.com"] },
        123, // mdm_channel_id
        "test-entity",
        "inbound-email",
        true,
      );
      expect(defaultProps.onSave).toHaveBeenCalled();
      expect(defaultProps.onFinish).toHaveBeenCalled();
    });
  });

  it("disables inputs when user lacks permissions", async () => {
    // Override auth mock for this test
    (useAuth as Mock).mockReturnValue({
      can: vi.fn().mockReturnValue(false),
      loginType: "admin",
    });

    (loadChannelSettings as Mock).mockResolvedValue({
      data: [mockChannelData],
    });

    render(<EmailInboundConfiguration {...defaultProps} />);

    await waitFor(() => {
      expect(screen.queryByText("loading_data")).not.toBeInTheDocument();
    });

    // Inputs should be disabled
    const firstInput = screen.getByDisplayValue("first@test.com");
    expect(firstInput).toBeDisabled();

    // Plus and minus buttons should be disabled
    const plusButtons = screen.getAllByTestId("icon-plus");
    expect(plusButtons[0].parentElement).toBeDisabled();

    // Save changes button should not be present
    expect(screen.queryByText("save_changes")).not.toBeInTheDocument();
  });
});
