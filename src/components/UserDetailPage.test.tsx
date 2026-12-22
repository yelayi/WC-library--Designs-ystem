import React from "react";
import { render, screen, within } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom";
import UserDetailPage, { CompanyUser, Invoice } from "./UserDetailPage";

// Mock UI components that might cause issues in JSDOM if they have complex logic
vi.mock("./UI", () => ({
  Card: ({ children, className }: any) => (
    <div className={`mock-card ${className}`}>{children}</div>
  ),
  Table: ({ children }: any) => <table>{children}</table>,
  Thead: ({ children }: any) => <thead>{children}</thead>,
  Tbody: ({ children }: any) => <tbody>{children}</tbody>,
  Tr: ({ children }: any) => <tr>{children}</tr>,
  Th: ({ children }: any) => <th>{children}</th>,
  Td: ({ children, colSpan, className }: any) => (
    <td colSpan={colSpan} className={className}>
      {children}
    </td>
  ),
}));

// Mock Icons
vi.mock("./Icons", () => ({
  Mail: () => <span data-testid="icon-mail">Mail</span>,
  Shield: () => <span data-testid="icon-shield">Shield</span>,
  Check: () => <span data-testid="icon-check">Check</span>,
  AlertCircle: () => <span data-testid="icon-alert">Alert</span>,
  ArrowUpRight: () => <span data-testid="icon-arrow">Arrow</span>,
  ChannelIcon: ({ type }: any) => (
    <span data-testid={`icon-channel-${type}`}>Channel</span>
  ),
}));

describe("UserDetailPage", () => {
  const mockTranslate = vi.fn((key: string) => key);

  const mockUser: CompanyUser = {
    id: "user-1",
    firstName: "John",
    lastName: "Doe",
    email: "john.doe@example.com",
    role: "Administrator",
    status: "Active",
    avatarInitials: "JD",
    authorizedChannels: ["EMAIL", "PRINT"],
  };

  const mockInvoices: Invoice[] = [
    {
      id: "inv-1",
      number: "INV-001",
      date: "2023-10-01",
      customer: "Acme Corp",
      net: 1000.5,
      channel: "EMAIL",
      status: "completed",
    },
    {
      id: "inv-2",
      number: "INV-002",
      date: "2023-10-05",
      customer: "Globex",
      net: 2500.0,
      channel: "PRINT",
      status: "failed",
    },
    {
      id: "inv-3",
      number: "INV-003",
      date: "2023-10-10",
      customer: "Initech",
      net: 500.0,
      channel: "EBILL",
      status: "draft",
    },
  ];

  it("renders user details correctly", () => {
    render(<UserDetailPage user={mockUser} invoices={[]} t={mockTranslate} />);

    expect(screen.getByText("JD")).toBeInTheDocument();
    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("john.doe@example.com")).toBeInTheDocument();
    expect(screen.getByText("Administrator")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
  });

  it("renders invoice table correctly with multiple invoices", () => {
    render(
      <UserDetailPage
        user={mockUser}
        invoices={mockInvoices}
        t={mockTranslate}
      />,
    );

    // Table Headers
    expect(screen.getByText("invoice #")).toBeInTheDocument();
    expect(screen.getByText("customer")).toBeInTheDocument();
    expect(screen.getByText("amount")).toBeInTheDocument();

    // Invoice 1
    expect(screen.getByText("INV-001")).toBeInTheDocument();
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
    expect(screen.getByText(/1['’]000\.50 CHF/)).toBeInTheDocument();
    expect(screen.getByText("sent")).toBeInTheDocument(); // completed status
    expect(screen.getByTestId("icon-channel-email")).toBeInTheDocument();

    // Invoice 2
    expect(screen.getByText("INV-002")).toBeInTheDocument();
    expect(screen.getByText("Globex")).toBeInTheDocument();
    expect(screen.getByText(/2['’]500\.00 CHF/)).toBeInTheDocument();
    expect(screen.getByText("status_failed")).toBeInTheDocument(); // failed status

    // Invoice 3
    expect(screen.getByText("INV-003")).toBeInTheDocument();
    expect(screen.getByText("Initech")).toBeInTheDocument();
    expect(screen.getByText("500.00 CHF")).toBeInTheDocument();
    expect(screen.getByText("status_draft")).toBeInTheDocument(); // draft status
  });

  it("renders empty state when no invoices are provided", () => {
    render(<UserDetailPage user={mockUser} invoices={[]} t={mockTranslate} />);

    expect(screen.getByText("no_assigned_invoices")).toBeInTheDocument();
  });

  it("renders correctly with null user", () => {
    render(<UserDetailPage user={null} invoices={[]} t={mockTranslate} />);

    // Total should still show 0
    expect(screen.getByText("0 total")).toBeInTheDocument();
    expect(screen.getByText("no_assigned_invoices")).toBeInTheDocument();
  });
});
