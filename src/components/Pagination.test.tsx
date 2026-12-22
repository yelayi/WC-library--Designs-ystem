import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import "@testing-library/jest-dom";
import { Pagination } from "./Pagination";
import { useToast } from "./ToastContext";

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({ t: (key: string) => key, language: "en" })),
}));

vi.mock("./ToastContext", () => ({
  useToast: vi.fn(() => ({ error: vi.fn(), success: vi.fn() })),
}));

vi.mock("./Icons", () => ({
  ChevronLeft: () => <div data-testid="icon-chevron-left" />,
  ChevronRight: () => <div data-testid="icon-chevron-right" />,
  Send: () => <div data-testid="icon-send" />,
}));

describe("Pagination Component", () => {
  const mockOnPageChange = vi.fn();
  const mockOnLimitChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const baseProps = {
    currentPage: 1,
    totalPages: 10,
    onPageChange: mockOnPageChange,
  };

  it("renders correct page numbers", () => {
    render(<Pagination {...baseProps} />);

    // Should render 1, 2, 3, 4, ..., 10
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("···")).toBeInTheDocument();
    expect(screen.getByText("10")).toBeInTheDocument();
  });

  it("calls onPageChange when clicking a page number", () => {
    render(<Pagination {...baseProps} />);
    fireEvent.click(screen.getByText("3"));
    expect(mockOnPageChange).toHaveBeenCalledWith(3);
  });

  it("handles previous and next buttons", () => {
    render(<Pagination {...baseProps} currentPage={5} />);

    fireEvent.click(screen.getByRole("button", { name: "previous_page" }));
    expect(mockOnPageChange).toHaveBeenCalledWith(4);

    fireEvent.click(screen.getByRole("button", { name: "next_page" }));
    expect(mockOnPageChange).toHaveBeenCalledWith(6);
  });

  it("disables previous button on first page and next button on last page", () => {
    const { rerender } = render(<Pagination {...baseProps} currentPage={1} />);
    expect(
      screen.getByRole("button", { name: "previous_page" }),
    ).toBeDisabled();

    rerender(<Pagination {...baseProps} currentPage={10} />);
    expect(screen.getByRole("button", { name: "next_page" })).toBeDisabled();
  });

  it("renders rows per page select if limit and onLimitChange are provided", () => {
    render(
      <Pagination
        {...baseProps}
        limit={20}
        onLimitChange={mockOnLimitChange}
      />,
    );

    const select = screen.getByRole("combobox", { name: "rows_per_page" });
    expect(select).toBeInTheDocument();
    expect(select).toHaveValue("20");

    fireEvent.change(select, { target: { value: "50" } });
    expect(mockOnLimitChange).toHaveBeenCalledWith(50);
    expect(mockOnPageChange).toHaveBeenCalledWith(1); // Resets to page 1
  });

  it("handles go to page input correctly", () => {
    render(<Pagination {...baseProps} />);

    const input = screen.getByPlaceholderText("goto_page");
    fireEvent.change(input, { target: { value: "5" } });

    const goButton = screen.getByRole("button", { name: "go" });
    fireEvent.click(goButton);

    expect(mockOnPageChange).toHaveBeenCalledWith(5);
  });

  it("shows toast error for invalid go to page input", () => {
    const mockToast = { error: vi.fn(), success: vi.fn() };
    (useToast as any).mockReturnValue(mockToast);

    render(<Pagination {...baseProps} />);

    const input = screen.getByPlaceholderText("goto_page");
    // Test out of bounds
    fireEvent.change(input, { target: { value: "11" } });

    const goButton = screen.getByRole("button", { name: "go" });
    fireEvent.click(goButton);

    expect(mockToast.error).toHaveBeenCalledWith("no_page_available");
    expect(mockOnPageChange).not.toHaveBeenCalled();
  });

  it("returns null if totalPages <= 0", () => {
    const { container } = render(<Pagination {...baseProps} totalPages={0} />);
    expect(container.firstChild).toBeNull();
  });
});
