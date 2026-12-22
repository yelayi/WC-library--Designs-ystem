import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, Mock } from "vitest";
import "@testing-library/jest-dom";
import EdiConfiguration from "./EdiConfiguration";
import {
  getEdiConnections,
  createEdiConnection,
} from "../services/ediApi";

// Mock API
vi.mock("../services/ediApi", () => ({
  getEdiConnections: vi.fn(),
  createEdiConnection: vi.fn(),
}));

// Mock LanguageContext
vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({
    t: (key: string) => key,
  })),
}));

// Mock simple Icons
vi.mock("./Icons", () => ({
  Search: () => <div data-testid="icon-search" />,
  Plus: () => <div data-testid="icon-plus" />,
  ArrowUpRight: () => <div data-testid="icon-arrow-up-right" />,
  RefreshCw: () => <div data-testid="icon-refresh" />,
  ChevronDown: () => <div data-testid="icon-chevron-down" />,
  ArrowDownLeft: () => <div data-testid="icon-arrow-down-left" />,
  SlidersHorizontal: () => <div data-testid="icon-sliders" />,
}));

describe("EdiConfiguration Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockConnections = [
    {
      id: "EDI-001",
      name: "Partner Alpha",
      email: "alpha@test.com",
      direction: "SEND",
      type: "INVOICE",
    },
    {
      id: "EDI-002",
      name: "Partner Beta",
      email: "beta@test.com",
      direction: "RECEIVE",
      type: "ORDER",
    },
  ];

  it("renders loading state initially", () => {
    (getEdiConnections as Mock).mockReturnValue(new Promise(() => {})); // Never resolves
    render(<EdiConfiguration />);
    expect(screen.getByText(/loading_connections/i)).toBeInTheDocument();
  });

  it("fetches and displays connections", async () => {
    (getEdiConnections as Mock).mockResolvedValue({
      data: mockConnections,
      error: null,
    });
    render(<EdiConfiguration />);

    await waitFor(() => {
      expect(
        screen.queryByText(/loading_connections/i),
      ).not.toBeInTheDocument();
    });

    expect(screen.getByText("EDI-001")).toBeInTheDocument();
    expect(screen.getByText("Partner Alpha")).toBeInTheDocument();
    expect(screen.getByText("EDI-002")).toBeInTheDocument();
    expect(screen.getByText("Partner Beta")).toBeInTheDocument();
  });

  it("filters connections by type tab", async () => {
    (getEdiConnections as Mock).mockResolvedValue({
      data: mockConnections,
      error: null,
    });
    render(<EdiConfiguration />);

    await waitFor(() => {
      expect(screen.getByText("Partner Alpha")).toBeInTheDocument();
    });

    // Click INVOICE tab
    fireEvent.click(screen.getByRole("button", { name: /invoice/i }));
    expect(screen.getByText("Partner Alpha")).toBeInTheDocument();
    expect(screen.queryByText("Partner Beta")).not.toBeInTheDocument();

    // Click ORDER tab
    fireEvent.click(screen.getByRole("button", { name: /order/i }));
    expect(screen.queryByText("Partner Alpha")).not.toBeInTheDocument();
    expect(screen.getByText("Partner Beta")).toBeInTheDocument();
  });

  it("switches to form view and handles creation", async () => {
    (getEdiConnections as Mock).mockResolvedValue({
      data: mockConnections,
      error: null,
    });
    (createEdiConnection as Mock).mockResolvedValue({
      data: {
        id: "EDI-003",
        name: "Partner Gamma",
        email: "gamma@test.com",
        direction: "SEND",
        type: "INVOICE",
      },
      error: null,
    });

    render(<EdiConfiguration />);

    await waitFor(() => {
      expect(screen.getByText("Partner Alpha")).toBeInTheDocument();
    });

    // Switch to form
    fireEvent.click(screen.getByText("new_connection"));
    expect(screen.getByText("direction_prompt")).toBeInTheDocument();

    // Wait for the re-fetch to complete after switching views
    await waitFor(() => {
      expect(screen.getByText("establish_connection")).toBeInTheDocument();
    });

    // Try submitting empty form to trigger validation
    fireEvent.click(screen.getByText("establish_connection"));

    await waitFor(() => {
      expect(screen.getAllByText(/required/i).length).toBeGreaterThan(0);
    });

    // Fill form
    const gatewayInput = screen.getByPlaceholderText(
      "e.g., gateway@partner.com",
    );
    fireEvent.change(gatewayInput, { target: { value: "gamma@test.com" } });

    await waitFor(() => {
      expect(screen.getByText("establish_connection")).toBeInTheDocument();
    });

    // Select partner (contact)
    const select = screen.getByRole("combobox");
    fireEvent.change(select, { target: { value: "EDI-001" } }); // Simulate selecting an existing partner as contact

    // Submit
    fireEvent.click(screen.getByText("establish_connection"));

    await waitFor(() => {
      expect(createEdiConnection).toHaveBeenCalledWith(
        {
          direction: "SEND",
          docType: "INVOICE",
          contact: "EDI-001",
          gateway: "gamma@test.com",
        },
        undefined,
      );
    });

    // Should switch back to list view and display new item
    expect(screen.queryByText("direction_prompt")).not.toBeInTheDocument();
    expect(screen.getByText("new_connection")).toBeInTheDocument();
  });

  it("displays API error if fetch fails", async () => {
    (getEdiConnections as Mock).mockResolvedValue({
      data: null,
      error: "Failed to fetch EDI",
    });
    render(<EdiConfiguration />);

    await waitFor(() => {
      expect(screen.getByText("Failed to fetch EDI")).toBeInTheDocument();
    });
  });
});
