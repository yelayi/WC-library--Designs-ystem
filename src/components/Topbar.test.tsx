import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, Mock } from "vitest";
import "@testing-library/jest-dom";
import Topbar from "./Topbar";
import { useTranslation } from "../language/LanguageContext";
import apiClient from "../services/api";

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(),
}));

vi.mock("../services/api", () => ({
  default: {
    get: vi.fn(),
  },
}));

// Mock Icons to reduce JSDOM complexity
vi.mock("./Icons", () => ({
  Menu: () => <span data-testid="icon-menu">Menu</span>,
  Search: () => <span data-testid="icon-search">Search</span>,
  PlayCircle: () => <span data-testid="icon-play">Play</span>,
  Sun: () => <span data-testid="icon-sun">Sun</span>,
  Moon: () => <span data-testid="icon-moon">Moon</span>,
  ChevronDown: () => <span data-testid="icon-chevron-down">ChevronDown</span>,
  ChevronUp: () => <span data-testid="icon-chevron-up">ChevronUp</span>,
  Settings: () => <span data-testid="icon-settings">Settings</span>,
  Grid3x3: () => <span data-testid="icon-grid">Grid</span>,
  User: () => <span data-testid="icon-user">User</span>,
  LogOut: () => <span data-testid="icon-logout">LogOut</span>,
  Globe: () => <span data-testid="icon-globe">Globe</span>,
  FileText: () => <span data-testid="icon-file-text">FileText</span>,
  CreditCard: () => <span data-testid="icon-credit-card">CreditCard</span>,
  Archive: () => <span data-testid="icon-archive">Archive</span>,
  ArrowRightLeft: () => (
    <span data-testid="icon-arrow-right-left">ArrowRightLeft</span>
  ),
  X: () => <span data-testid="icon-x">X</span>,
  ChevronRight: () => (
    <span data-testid="icon-chevron-right">ChevronRight</span>
  ),
  AlertCircle: () => <span data-testid="icon-alert-circle">AlertCircle</span>,
  Building: () => <span data-testid="icon-building">Building</span>,
  Activity: () => <span data-testid="icon-activity">Activity</span>,
  LayoutDashboard: () => (
    <span data-testid="icon-layout-dashboard">LayoutDashboard</span>
  ),
  RefreshCw: () => <span data-testid="icon-refresh">RefreshCw</span>,
}));

describe("Topbar Component", () => {
  const mockToggleSidebar = vi.fn();
  const mockOnSignOut = vi.fn();
  const mockOnNavigateProfile = vi.fn();
  const mockOnNavigateAdmin = vi.fn();
  const mockOnSearchChange = vi.fn();
  const mockSetLanguage = vi.fn();

  const baseProps = {
    toggleSidebar: mockToggleSidebar,
    collapsed: false,
    user: { firstName: "John", lastName: "Doe", email: "john@example.com" },
    onSignOut: mockOnSignOut,
    onNavigateProfile: mockOnNavigateProfile,
    onNavigateAdmin: mockOnNavigateAdmin,
    onSearchChange: mockOnSearchChange,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useTranslation as Mock).mockReturnValue({
      language: "en",
      setLanguage: mockSetLanguage,
      t: (key: string) => key,
    });

    // Clear localStorage
    localStorage.clear();
  });

  it("renders correctly with user details", () => {
    render(<Topbar {...baseProps} />);

    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("JD")).toBeInTheDocument(); // Avatar initials
    expect(screen.getByTestId("icon-menu")).toBeInTheDocument();
  });

  it("toggles sidebar on menu click", () => {
    render(<Topbar {...baseProps} />);
    const menuBtn = screen.getByTestId("icon-menu").parentElement!;
    fireEvent.click(menuBtn);
    expect(mockToggleSidebar).toHaveBeenCalled();
  });

  it("toggles dark mode", () => {
    render(<Topbar {...baseProps} />);

    // By default, it initializes from localStorage or defaults to true (dark mode)
    // In JSDOM, localStorage is empty, so it defaults to true
    expect(screen.getByTestId("icon-sun")).toBeInTheDocument();

    // Toggle to light mode
    fireEvent.click(screen.getByTestId("icon-sun").parentElement!);
    expect(screen.getByTestId("icon-moon")).toBeInTheDocument();
    expect(localStorage.getItem("theme")).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    // Toggle back to dark mode
    fireEvent.click(screen.getByTestId("icon-moon").parentElement!);
    expect(screen.getByTestId("icon-sun")).toBeInTheDocument();
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("opens and closes profile dropdown and triggers sign out", async () => {
    render(<Topbar {...baseProps} />);

    const profileToggle = screen
      .getByText("John Doe")
      .closest("div")!.parentElement!;

    // Open dropdown
    fireEvent.click(profileToggle);
    expect(screen.getByText("john@example.com")).toBeInTheDocument();

    // Click sign out
    fireEvent.click(screen.getByText("sign_out"));
    expect(mockOnSignOut).toHaveBeenCalled();
  });

  it("re-enables sign out after onSignOut resolves without navigating away", async () => {
    let resolveSignOut!: () => void;
    const pendingSignOut = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSignOut = resolve;
        }),
    );

    render(<Topbar {...baseProps} onSignOut={pendingSignOut} />);

    const profileToggle = screen
      .getByText("John Doe")
      .closest("div")!.parentElement!;
    fireEvent.click(profileToggle);

    const signOutBtn = screen.getByText("sign_out").closest("button")!;
    fireEvent.click(signOutBtn);

    expect(signOutBtn).toBeDisabled();

    resolveSignOut();
    await waitFor(() => {
      expect(screen.getByText("sign_out").closest("button")).not.toBeDisabled();
    });
  });

  it("navigates to profile settings", () => {
    render(<Topbar {...baseProps} />);

    // Open dropdown
    const profileToggle = screen
      .getByText("John Doe")
      .closest("div")!.parentElement!;
    fireEvent.click(profileToggle);

    // Click profile settings
    fireEvent.click(screen.getByText("profile_settings"));
    expect(mockOnNavigateProfile).toHaveBeenCalled();
  });

  it("fetches and displays tenant name when loginType is user", async () => {
    (apiClient.get as Mock).mockResolvedValue({
      data: { name: "Acme Corporation" },
    });

    render(<Topbar {...baseProps} loginType="user" entityId="tenant-1" />);

    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledWith(
        "/cdm/customer?customer_id=tenant-1",
      );
      // Look for the specific elements containing the text
      const elements = screen.getAllByText("Acme Corporation");
      expect(elements.length).toBeGreaterThan(0);
    });
  });

  it("handles language switcher", () => {
    render(<Topbar {...baseProps} />);

    // Click language switcher
    fireEvent.click(screen.getByText("en").parentElement!);

    // Should see language options
    expect(screen.getByText("english")).toBeInTheDocument();
    expect(screen.getByText("german")).toBeInTheDocument();

    // Select German
    fireEvent.click(screen.getByText("german"));
    expect(mockSetLanguage).toHaveBeenCalledWith("de");
  });

  it("calls onSearchChange when typing in search bar", () => {
    render(<Topbar {...baseProps} />);

    const searchInput = screen.getByPlaceholderText("search_resources_admin");
    fireEvent.change(searchInput, { target: { value: "test query" } });

    expect(mockOnSearchChange).toHaveBeenCalledWith("test query");
  });

  it("shows search results grouped by category when typing", () => {
    render(<Topbar {...baseProps} />);

    const searchInput = screen.getByPlaceholderText("search_resources_admin");
    fireEvent.change(searchInput, { target: { value: "debtors" } });

    expect(screen.getByText("invoices")).toBeInTheDocument();
    expect(screen.getByText("/octosuite/debtors/invoice")).toBeInTheDocument();
  });

  it("shows no results found state when query matches nothing", () => {
    render(<Topbar {...baseProps} />);

    const searchInput = screen.getByPlaceholderText("search_resources_admin");
    fireEvent.change(searchInput, { target: { value: "nonexistentquery123" } });

    expect(screen.getByText("no_results_found")).toBeInTheDocument();
  });

  it("supports keyboard navigation (ArrowDown, ArrowUp, Escape)", () => {
    render(<Topbar {...baseProps} />);

    const searchInput = screen.getByPlaceholderText("search_resources_admin");
    fireEvent.change(searchInput, { target: { value: "user" } });

    // Open dropdown and press ArrowDown
    fireEvent.keyDown(searchInput, { key: "ArrowDown" });
    fireEvent.keyDown(searchInput, { key: "ArrowDown" });

    // Press Escape to close dropdown and clear query
    fireEvent.keyDown(searchInput, { key: "Escape" });
    expect(searchInput).toHaveValue("");
  });

  it("clears search when clear button (X) is clicked", () => {
    render(<Topbar {...baseProps} />);

    const searchInput = screen.getByPlaceholderText("search_resources_admin");
    fireEvent.change(searchInput, { target: { value: "ebill" } });
    expect(screen.getByText("ebill_configuration")).toBeInTheDocument();

    const clearButton = screen.getByTestId("clear-search-btn");
    fireEvent.click(clearButton);

    expect(searchInput).toHaveValue("");
  });

  it("scopes search items and prepends /octosuite-admin prefix when in Admin app", () => {
    render(
      <Topbar {...baseProps} isAdmin={true} basePath="/octosuite-admin" />,
    );

    const searchInput = screen.getByPlaceholderText("search_resources_admin");
    fireEvent.change(searchInput, { target: { value: "companies" } });

    expect(screen.getByText("companies_admin")).toBeInTheDocument();
    expect(screen.getByText("/octosuite-admin/companies")).toBeInTheDocument();
  });

  it("scopes search items and prepends /octosuite prefix when in regular OctoSuite app", () => {
    render(<Topbar {...baseProps} basePath="/octosuite" />);

    const searchInput = screen.getByPlaceholderText("search_resources_admin");
    fireEvent.change(searchInput, { target: { value: "dashboard" } });

    expect(screen.getByText("dashboard")).toBeInTheDocument();
    expect(screen.getByText("/octosuite/dashboard")).toBeInTheDocument();

    // Companies should not appear in regular OctoSuite app search
    fireEvent.change(searchInput, { target: { value: "companies" } });
    expect(screen.getByText("no_results_found")).toBeInTheDocument();
  });

  describe("API Search Integration", () => {
    it("fetches and renders backend search results with subtitle and category", async () => {
      (apiClient.get as Mock).mockImplementation((url: string) => {
        if (url === "/txn/search") {
          return Promise.resolve({
            data: {
              query: "acme",
              partial: false,
              took_ms: 32,
              groups: [
                {
                  type: "company",
                  status: "ok",
                  items: [
                    {
                      id: "1001",
                      title: "Acme Corp Ltd",
                      subtitle: "CHE-123.456.789 · Zurich · Active",
                      url: "/companies/1001",
                    },
                  ],
                  took_ms: 28,
                },
              ],
            },
          });
        }
        return Promise.resolve({ data: {} });
      });

      render(<Topbar {...baseProps} />);

      const searchInput = screen.getByPlaceholderText("search_resources_admin");
      fireEvent.change(searchInput, { target: { value: "acme" } });

      await waitFor(
        () => {
          expect(screen.getByText("Acme Corp Ltd")).toBeInTheDocument();
          expect(
            screen.getByText("CHE-123.456.789 · Zurich · Active"),
          ).toBeInTheDocument();
          expect(screen.getByText("Companies")).toBeInTheDocument();
        },
        { timeout: 1500 },
      );
    });

    it("displays partial results warning when downstream timeout occurs", async () => {
      (apiClient.get as Mock).mockImplementation((url: string) => {
        if (url === "/txn/search") {
          return Promise.resolve({
            data: {
              query: "acme",
              partial: true,
              took_ms: 612,
              groups: [
                {
                  type: "company",
                  status: "timeout",
                  items: [],
                  took_ms: 601,
                },
                {
                  type: "transaction",
                  status: "ok",
                  items: [
                    {
                      id: "tx-1",
                      title: "INV-2024-001",
                      subtitle: "1500.00 CHF",
                      url: "/transactions/tx-1",
                    },
                  ],
                  took_ms: 12,
                },
              ],
            },
          });
        }
        return Promise.resolve({ data: {} });
      });

      render(<Topbar {...baseProps} />);

      const searchInput = screen.getByPlaceholderText("search_resources_admin");
      fireEvent.change(searchInput, { target: { value: "acme" } });

      await waitFor(
        () => {
          expect(
            screen.getByText("partial_search_results"),
          ).toBeInTheDocument();
          expect(screen.getByText("INV-2024-001")).toBeInTheDocument();
        },
        { timeout: 1500 },
      );
    });

    it("handles 503 load shedding error gracefully with server busy message", async () => {
      (apiClient.get as Mock).mockImplementation((url: string) => {
        if (url === "/txn/search") {
          return Promise.reject({
            response: { status: 503 },
          });
        }
        return Promise.resolve({ data: {} });
      });

      render(<Topbar {...baseProps} />);

      const searchInput = screen.getByPlaceholderText("search_resources_admin");
      fireEvent.change(searchInput, { target: { value: "acme" } });

      await waitFor(
        () => {
          expect(screen.getByText("server_busy_retry")).toBeInTheDocument();
        },
        { timeout: 1500 },
      );
    });

    it("switches search scope using the scope filter pills", async () => {
      render(<Topbar {...baseProps} />);

      const searchInput = screen.getByPlaceholderText("search_resources_admin");
      fireEvent.change(searchInput, { target: { value: "user" } });

      // Click the 'pages' scope tab
      const pagesScopeBtn = screen.getByTestId("search-scope-pages");
      fireEvent.click(pagesScopeBtn);

      expect(pagesScopeBtn).toHaveClass("font-semibold");
    });
  });

  describe("Profile Dropdown ADMIN console button", () => {
    const originalPath = window.location.pathname;

    afterEach(() => {
      window.history.pushState({}, "", originalPath);
    });

    it("renders ADMIN console before Profile Settings on /octosuite-admin/ routes and opens /platform-admin/ in new tab", () => {
      const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
      window.history.pushState({}, "", "/octosuite-admin/");
      render(<Topbar {...baseProps} />);

      fireEvent.click(screen.getByText("John Doe"));

      const adminConsoleBtn = screen
        .getByText("admin_console")
        .closest("button");
      const profileSettingsBtn = screen
        .getByText("profile_settings")
        .closest("button");

      expect(adminConsoleBtn).toBeInTheDocument();
      expect(profileSettingsBtn).toBeInTheDocument();
      expect(
        adminConsoleBtn!.compareDocumentPosition(profileSettingsBtn!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();

      fireEvent.click(adminConsoleBtn!);
      expect(openSpy).toHaveBeenCalledWith(
        "/platform-admin/",
        "_blank",
        "noopener,noreferrer",
      );
      expect(screen.queryByText("admin_console")).not.toBeInTheDocument();
      openSpy.mockRestore();
    });

    it("renders ADMIN console on /smartdoc-admin/ routes", () => {
      window.history.pushState({}, "", "/smartdoc-admin/dashboard");
      render(<Topbar {...baseProps} />);

      fireEvent.click(screen.getByText("John Doe"));

      expect(screen.getByText("admin_console")).toBeInTheDocument();
    });

    it("does not render ADMIN console when first route segment is not octosuite-admin or smartdoc-admin", () => {
      for (const path of [
        "/octosuite/",
        "/smartdoc/",
        "/platform-admin/",
        "/octosuite/octosuite-admin",
      ]) {
        window.history.pushState({}, "", path);
        const { unmount } = render(<Topbar {...baseProps} />);

        fireEvent.click(screen.getByText("John Doe"));

        expect(screen.queryByText("admin_console")).not.toBeInTheDocument();
        expect(screen.getByText("profile_settings")).toBeInTheDocument();
        unmount();
      }
    });
  });
});
