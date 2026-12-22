import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import "@testing-library/jest-dom";
import DigitalTransformationChart from "./DigitalTransformationChart";

// Mock Recharts ResponsiveContainer to just render children so they can be queried
vi.mock("recharts", async (importOriginal) => {
  const OriginalRecharts = await importOriginal<any>();
  return {
    ...OriginalRecharts,
    ResponsiveContainer: ({ children }: any) => <div>{children}</div>,
    // We don't need to mock the internals of ComposedChart for basic component tests,
    // JSDOM can handle the SVG nodes rendering mostly fine if ResponsiveContainer has a width.
  };
});

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({
    t: (key: string) => key,
  })),
}));

describe("DigitalTransformationChart Component", () => {
  const mockData = [
    {
      label: "Jan",
      print: 100,
      ebill: 50,
      email: 50,
      total: 200,
      adoptionRate: 50.0,
    },
    {
      label: "Feb",
      print: 80,
      ebill: 70,
      email: 50,
      total: 200,
      adoptionRate: 60.0,
    },
  ];

  const defaultProps = {
    data: mockData,
    period: "Month" as const,
    onPeriodChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders chart titles and legend", () => {
    render(<DigitalTransformationChart {...defaultProps} />);

    expect(
      screen.getByText("digital_transformation_journey"),
    ).toBeInTheDocument();
    expect(screen.getByText("physical_vs_digital_volume")).toBeInTheDocument();

    // Legend labels
    expect(screen.getByText("ebill_label")).toBeInTheDocument();
    expect(screen.getByText("email_label")).toBeInTheDocument();
    expect(screen.getByText("print_legacy")).toBeInTheDocument();
    expect(screen.getByText("adoption_rate")).toBeInTheDocument();
  });

  it("renders period toggles and handles clicks", () => {
    render(<DigitalTransformationChart {...defaultProps} />);

    const weekBtn = screen.getByText("week");
    const monthBtn = screen.getByText("month");
    const yearBtn = screen.getByText("year");

    expect(weekBtn).toBeInTheDocument();
    expect(monthBtn).toBeInTheDocument();
    expect(yearBtn).toBeInTheDocument();

    fireEvent.click(weekBtn);
    expect(defaultProps.onPeriodChange).toHaveBeenCalledWith("Week");
  });

  it("renders SearchableDropdown when isAdmin is true and handles selection", () => {
    const mockCompanies = [
      { name: "Company A", id: "1" },
      { name: "Company B", id: "2" },
    ];
    const mockOnCompanyChange = vi.fn();

    render(
      <DigitalTransformationChart
        {...defaultProps}
        isAdmin={true}
        companyOptions={mockCompanies}
        selectedCompany={mockCompanies[0]}
        onCompanyChange={mockOnCompanyChange}
      />,
    );

    // Dropdown trigger should display selected company
    expect(screen.getByText("Company A")).toBeInTheDocument();

    // Click dropdown to open
    fireEvent.click(screen.getByText("Company A"));

    // Dropdown options should be visible
    expect(screen.getByText("Company B")).toBeInTheDocument();

    // Select Company B
    fireEvent.click(screen.getByText("Company B"));

    expect(mockOnCompanyChange).toHaveBeenCalledWith({
      name: "Company B",
      id: "2",
    });
  });

  it("filters searchable dropdown options based on search input", async () => {
    const mockCompanies = [
      { name: "Apple Inc", id: "1" },
      { name: "Banana Corp", id: "2" },
    ];

    render(
      <DigitalTransformationChart
        {...defaultProps}
        isAdmin={true}
        companyOptions={mockCompanies}
        selectedCompany={null} // use placeholder
        onCompanyChange={vi.fn()}
      />,
    );

    // Click to open dropdown (via placeholder text)
    fireEvent.click(screen.getByText("select_company"));

    // Search input should be visible
    const searchInput = screen.getByPlaceholderText("search");

    // Type into search
    fireEvent.change(searchInput, { target: { value: "Banana" } });

    // Apple should be hidden, Banana should be visible
    expect(screen.queryByText("Apple Inc")).not.toBeInTheDocument();
    expect(screen.getByText("Banana Corp")).toBeInTheDocument();
  });

  it("displays loading skeleton when isLoading is true", () => {
    const { container } = render(
      <DigitalTransformationChart {...defaultProps} isLoading={true} />,
    );

    // The wrapper div should have the skeleton-active class
    expect(container.firstChild).toHaveClass("skeleton-active");
  });
});
