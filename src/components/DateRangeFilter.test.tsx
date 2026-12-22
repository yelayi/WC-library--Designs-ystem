import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import "@testing-library/jest-dom";
import { DateRangeFilter } from "./DateRangeFilter";

vi.mock("react-datepicker", () => {
  return {
    default: (props: any) => (
      <input
        data-testid="mock-datepicker"
        value={props.selected ? props.selected.toISOString() : ""}
        onChange={(e) => {
          if (e.target.value) {
            props.onChange(new Date(e.target.value));
          } else {
            props.onChange(null);
          }
        }}
      />
    ),
  };
});

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({
    t: (key: string) => key,
    language: "en",
  })),
}));

describe("DateRangeFilter Component", () => {
  const mockOnFilterChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    // Mock system time to a fixed date so 120 days calculation is predictable
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2023-10-31T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders with placeholder text when not active", () => {
    render(
      <DateRangeFilter
        onFilterChange={mockOnFilterChange}
        placeholder="Custom Placeholder"
      />,
    );
    expect(screen.getByText("Custom Placeholder")).toBeInTheDocument();
  });

  it("opens popup when clicked", () => {
    render(<DateRangeFilter onFilterChange={mockOnFilterChange} />);

    // Click trigger
    fireEvent.click(screen.getByText("filter_placeholder_admin"));

    // Portal content should appear
    expect(screen.getByText("date_and_time")).toBeInTheDocument();
    expect(screen.getByText("from_date")).toBeInTheDocument();
    expect(screen.getByText("to_date")).toBeInTheDocument();
  });

  it("applies default filter (last 120 days) if simply opened and applied", async () => {
    render(<DateRangeFilter onFilterChange={mockOnFilterChange} />);

    fireEvent.click(screen.getByText("filter_placeholder_admin"));

    // Apply button
    fireEvent.click(screen.getByText("apply_filter"));

    // 120 days before 2023-10-31 is 2023-07-03
    await waitFor(() => {
      expect(mockOnFilterChange).toHaveBeenCalledTimes(1);
      const parsedArg = JSON.parse(mockOnFilterChange.mock.calls[0][0]);
      expect(parsedArg.from).toContain("2023-07-03");
      expect(parsedArg.to).toContain("2023-10-31");
    });
  });

  it("validates time conflict (from > to)", async () => {
    render(<DateRangeFilter onFilterChange={mockOnFilterChange} />);
    fireEvent.click(screen.getByText("filter_placeholder_admin"));

    // The initial time depends on the local timezone of the test runner.
    // Instead of querying by value, we can query by type.
    const dateInputs = screen.getAllByTestId("mock-datepicker");
    const fromTimeInput = dateInputs[1];

    // Set fromDate = toDate (2023-10-31)
    fireEvent.change(dateInputs[0], {
      target: { value: "2023-10-31T00:00:00Z" },
    });

    // Set fromTime to 18:00 (which is > default toTime of 12:00)
    fireEvent.change(fromTimeInput, {
      target: { value: "1970-01-01T18:00:00Z" },
    });

    await waitFor(() => {
      expect(screen.getByText("date_range_time_conflict")).toBeInTheDocument();
      expect(screen.getByText("apply_filter")).toBeDisabled();
    });
  });

  it("validates 120 day maximum range", async () => {
    render(<DateRangeFilter onFilterChange={mockOnFilterChange} />);
    fireEvent.click(screen.getByText("filter_placeholder_admin"));

    const dateInputs = screen.getAllByTestId("mock-datepicker");
    // Set fromDate to more than 120 days ago (e.g. 150 days ago)
    // 2023-01-01 is way more than 120 days
    fireEvent.change(dateInputs[0], {
      target: { value: "2023-01-01T00:00:00Z" },
    });

    await waitFor(() => {
      expect(screen.getByText("date_range_max_120_days")).toBeInTheDocument();
      expect(screen.getByText("apply_filter")).toBeDisabled();
    });
  });

  it("clears filter when clear button is clicked", async () => {
    render(<DateRangeFilter onFilterChange={mockOnFilterChange} />);

    // Open popup
    fireEvent.click(screen.getByText("filter_placeholder_admin"));

    // Click apply to make it active
    fireEvent.click(screen.getByText("apply_filter"));
    expect(mockOnFilterChange).toHaveBeenCalledTimes(1);

    // Open popup again
    // Now the trigger shows the dates in MM/DD/YYYY format
    const trigger = screen.getByText("07/03/2023 - 10/31/2023");
    fireEvent.click(trigger);

    // Click clear inside popup
    fireEvent.click(screen.getByText("clear"));

    // Should call onFilterChange with empty string
    expect(mockOnFilterChange).toHaveBeenCalledWith("");

    // Shows placeholder again
    expect(screen.getByText("filter_placeholder_admin")).toBeInTheDocument();
  });
});
