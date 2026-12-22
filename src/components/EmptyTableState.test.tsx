import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom";
import { EmptyTableState } from "./EmptyTableState";

vi.mock("../language/LanguageContext", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe("EmptyTableState Component", () => {
  it("renders default fallback title and description", () => {
    render(<EmptyTableState />);
    expect(screen.getByText("no_data_found")).toBeInTheDocument();
    expect(screen.getByText("no_data_description")).toBeInTheDocument();
  });

  it("renders custom title and description when provided", () => {
    render(
      <EmptyTableState
        title="Custom Empty"
        description="Nothing here to show"
      />,
    );
    expect(screen.getByText("Custom Empty")).toBeInTheDocument();
    expect(screen.getByText("Nothing here to show")).toBeInTheDocument();
  });

  it("renders action button and triggers onAction callback when clicked", () => {
    const handleAction = vi.fn();
    render(<EmptyTableState actionLabel="Add Item" onAction={handleAction} />);

    const button = screen.getByRole("button", { name: /add item/i });
    expect(button).toBeInTheDocument();
    fireEvent.click(button);
    expect(handleAction).toHaveBeenCalledTimes(1);
  });

  it("renders custom icon when provided", () => {
    render(
      <EmptyTableState icon={<span data-testid="custom-icon">Icon</span>} />,
    );
    expect(screen.getByTestId("custom-icon")).toBeInTheDocument();
  });
});
