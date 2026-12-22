import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import "@testing-library/jest-dom";
import FieldRenderer from "./FormFileRender";

vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({
    t: (key: string) => key,
    language: "en",
  })),
}));

describe("FieldRenderer Component", () => {
  const mockOnChange = vi.fn();
  const mockOnBlur = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const baseProps = {
    fieldKey: "test-field",
    value: "",
    onChange: mockOnChange,
    onBlur: mockOnBlur,
  };

  it("renders a standard text input by default", () => {
    const config = {
      json_path: "data.test",
      templateOptions: { label: "Test Label", input: "text" },
    };
    render(<FieldRenderer {...baseProps} config={config as any} />);

    const input = screen.getByPlaceholderText("Enter Test Label");
    expect(input).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "Hello" } });
    expect(mockOnChange).toHaveBeenCalledWith("data.test", "Hello");
  });

  it("renders read-only display when isReadonly is true", () => {
    const config = {
      json_path: "data.test",
      readonly: true,
      templateOptions: { label: "Test Label", input: "text" },
    };
    render(
      <FieldRenderer
        {...baseProps}
        config={config as any}
        value="ReadOnlyValue"
      />,
    );

    // In readonly mode, it displays the value directly in a div
    expect(screen.getByText("ReadOnlyValue")).toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText("Enter Test Label"),
    ).not.toBeInTheDocument();
  });

  it("renders a select input and fires change event", () => {
    const config = {
      json_path: "data.select",
      templateOptions: {
        label: "Select Label",
        input: "select",
        validation: {
          allowed: [
            { name: "Opt 1", value: "opt1" },
            { name: "Opt 2", value: "opt2" },
          ],
        },
      },
    };
    render(<FieldRenderer {...baseProps} config={config as any} />);

    const select = screen.getByRole("combobox");
    expect(select).toBeInTheDocument();

    fireEvent.change(select, { target: { value: "opt2" } });
    expect(mockOnChange).toHaveBeenCalledWith("data.select", "opt2");
  });

  it("auto-selects option if select has only 1 rawOption and value is empty", () => {
    const config = {
      json_path: "data.select",
      templateOptions: {
        label: "Select Label",
        input: "select",
        validation: { allowed: [{ name: "Only Opt", value: "only_opt" }] },
      },
    };

    render(<FieldRenderer {...baseProps} config={config as any} />);
    // Should call onChange immediately on mount
    expect(mockOnChange).toHaveBeenCalledWith("data.select", "only_opt");
  });

  it("renders a toggle/checkbox input", () => {
    const config = {
      json_path: "data.check",
      templateOptions: { label: "Check Label", input: "checkbox" },
    };
    render(
      <FieldRenderer {...baseProps} config={config as any} value={true} />,
    );

    // React Switch/Toggle usually renders a button
    const toggle = screen.getByRole("button");
    expect(toggle).toBeInTheDocument();
  });

  it("renders a radio group input", () => {
    const config = {
      json_path: "data.radio",
      templateOptions: {
        label: "Radio Label",
        input: "radio",
        validation: {
          allowed: [
            { name: "Radio 1", value: "r1" },
            { name: "Radio 2", value: "r2" },
          ],
        },
      },
    };
    render(<FieldRenderer {...baseProps} config={config as any} value="r1" />);

    // Get radios (rendered as buttons in UI)
    const radios = screen.getAllByRole("button");
    expect(radios).toHaveLength(2);

    fireEvent.click(radios[1]);
    expect(mockOnChange).toHaveBeenCalledWith("data.radio", "r2");
  });
});
