import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, Mock } from "vitest";
import "@testing-library/jest-dom";
import ChannelPriority from "./ChannelPriority";
import {
  getDeliveryRouting,
  updateDeliveryRouting,
} from "../services/cdm";
import { useToast } from "./ToastContext";
import { useTranslation } from "../language/LanguageContext";

vi.mock("../services/cdm", () => ({
  getDeliveryRouting: vi.fn(),
  updateDeliveryRouting: vi.fn(),
}));

vi.mock("./ToastContext", () => ({
  useToast: vi.fn(),
}));

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(),
}));

// Mock BrandLogo and Icons so they don't complicate the DOM
vi.mock("./BrandLogo", () => ({
  BrandLogo: ({ type }: any) => <div data-testid={`brand-logo-${type}`} />,
}));

vi.mock("./Icons", () => ({
  ListOrdered: () => <div data-testid="icon-list" />,
  ChevronUp: () => <div data-testid="icon-up" />,
  ChevronDown: () => <div data-testid="icon-down" />,
}));

describe("ChannelPriority Component", () => {
  const mockToast = {
    success: vi.fn(),
    error: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useToast as Mock).mockReturnValue(mockToast);
    (useTranslation as unknown as Mock).mockReturnValue({
      t: (key: string) => key,
    });
  });

  const defaultProps = {
    entityId: "test-entity-123",
    onSave: vi.fn(),
    onCancel: vi.fn(),
  };

  it("renders loading state initially when fetching data", () => {
    (getDeliveryRouting as Mock).mockReturnValue(new Promise(() => {})); // Never resolves
    render(<ChannelPriority {...defaultProps} />);
    expect(screen.getByText("loading")).toBeInTheDocument();
  });

  it("renders error state when API returns 404", async () => {
    const error: any = new Error("Not found");
    error.response = { status: 404 };
    (getDeliveryRouting as Mock).mockRejectedValue(error);

    render(<ChannelPriority {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("no_service_configuration")).toBeInTheDocument();
    });
  });

  it("fetches and renders channels based on API preference", async () => {
    const mockResponse = {
      data: {
        channel_preference: [
          { priority: 1, channel: "email" },
          { priority: 2, channel: "ebill" },
          { priority: 3, channel: "print" },
        ],
      },
    };
    (getDeliveryRouting as Mock).mockResolvedValue(mockResponse);

    render(<ChannelPriority {...defaultProps} />);

    await waitFor(() => {
      expect(screen.queryByText("loading")).not.toBeInTheDocument();
    });

    const emailEl = screen.getByText(/email/i);
    const ebillEl = screen.getByText(/eBill/i);

    // Based on DOM structure we can verify order by getting all channel name elements
    const channels = screen.getAllByText(/^(eMail|eBill|Print)$/i);
    expect(channels[0]).toHaveTextContent(/email/i);
    expect(channels[1]).toHaveTextContent(/ebill/i);
    expect(channels[2]).toHaveTextContent(/print/i);
  });

  it("allows moving channels up and down and disables edge buttons", async () => {
    const mockResponse = {
      data: {
        channel_preference: [
          { priority: 1, channel: "ebill" },
          { priority: 2, channel: "email" },
          { priority: 3, channel: "print" },
        ],
      },
    };
    (getDeliveryRouting as Mock).mockResolvedValue(mockResponse);

    render(<ChannelPriority {...defaultProps} />);

    await waitFor(() => {
      expect(screen.queryByText("loading")).not.toBeInTheDocument();
    });

    const buttons = screen.getAllByRole("button");
    // Button order: Channel0 (up, down), Channel1 (up, down), Channel2 (up, down), Cancel, Save
    const upButton0 = buttons[0];
    const downButton0 = buttons[1];
    const upButton1 = buttons[2];
    const downButton1 = buttons[3];
    const upButton2 = buttons[4];
    const downButton2 = buttons[5];

    // Top channel's up button should be disabled
    expect(upButton0).toBeDisabled();
    // Bottom channel's down button should be disabled
    expect(downButton2).toBeDisabled();

    // Move "email" (index 1) UP to index 0
    fireEvent.click(upButton1);

    // Re-query text elements
    let channelNames = screen.getAllByText(/^(eMail|eBill|Print)$/i);
    expect(channelNames[0]).toHaveTextContent(/email/i);
    expect(channelNames[1]).toHaveTextContent(/ebill/i);

    // Move "email" (now index 0) DOWN to index 1
    // Note that the buttons remain in the same DOM tree slots!
    // But since the DOM re-renders, let's re-query buttons.
    const newButtons = screen.getAllByRole("button");
    fireEvent.click(newButtons[1]); // down button for index 0

    channelNames = screen.getAllByText(/^(eMail|eBill|Print)$/i);
    expect(channelNames[0]).toHaveTextContent(/ebill/i);
    expect(channelNames[1]).toHaveTextContent(/email/i);
  });

  it("calls updateDeliveryRouting on save and invokes onSave callback", async () => {
    const mockResponse = {
      data: {
        channel_preference: [
          { priority: 1, channel: "ebill" },
          { priority: 2, channel: "email" },
        ],
      },
    };
    (getDeliveryRouting as Mock).mockResolvedValue(mockResponse);
    (updateDeliveryRouting as Mock).mockResolvedValue({ success: true });

    render(<ChannelPriority {...defaultProps} />);

    await waitFor(() => {
      expect(screen.queryByText("loading")).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("save_order"));

    await waitFor(() => {
      expect(updateDeliveryRouting).toHaveBeenCalledWith("test-entity-123", {
        DeliveryRouting: {
          channel_preference: [
            { priority: 1, channel: "ebill" },
            { priority: 2, channel: "email" },
          ],
        },
      });
      expect(mockToast.success).toHaveBeenCalledWith(
        "channel_priority_saved_successfully",
      );
      expect(defaultProps.onSave).toHaveBeenCalled();
    });
  });

  it("calls onCancel when cancel button is clicked", async () => {
    (getDeliveryRouting as Mock).mockResolvedValue({ data: {} });

    render(<ChannelPriority {...defaultProps} />);

    await waitFor(() => {
      expect(screen.queryByText("loading")).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("cancel"));
    expect(defaultProps.onCancel).toHaveBeenCalledTimes(1);
  });
});
