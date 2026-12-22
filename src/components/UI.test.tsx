import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom";
import {
  Card,
  Button,
  Toggle,
  Radio,
  Badge,
  Input,
  Select,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  PageHeader,
  Spinner,
} from "./UI";

vi.mock("../language/LanguageContext", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe("UI Components", () => {
  describe("Card", () => {
    it("renders children with standard styles", () => {
      render(<Card>Card Content</Card>);
      expect(screen.getByText("Card Content")).toBeInTheDocument();
    });

    it("handles click events when onClick is provided", () => {
      const handleClick = vi.fn();
      render(<Card onClick={handleClick}>Clickable Card</Card>);
      fireEvent.click(screen.getByText("Clickable Card"));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });
  });

  describe("Button", () => {
    it("renders button with variant and handles click", () => {
      const handleClick = vi.fn();
      render(
        <Button variant="primary" onClick={handleClick}>
          Submit
        </Button>,
      );
      const btn = screen.getByRole("button", { name: "Submit" });
      expect(btn).toBeInTheDocument();
      fireEvent.click(btn);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it("honors disabled prop", () => {
      render(<Button disabled>Disabled Button</Button>);
      const btn = screen.getByRole("button", { name: "Disabled Button" });
      expect(btn).toBeDisabled();
    });
  });

  describe("Toggle", () => {
    it("renders and triggers onChange when clicked", () => {
      const handleChange = vi.fn();
      render(
        <Toggle
          id="test-toggle"
          label="Enable Feature"
          enabled={false}
          onChange={handleChange}
        />,
      );
      expect(screen.getByText("Enable Feature")).toBeInTheDocument();

      const toggleBtn = screen.getByRole("button");
      fireEvent.click(toggleBtn);
      expect(handleChange).toHaveBeenCalledWith("test-toggle", true);
    });
  });

  describe("Radio and RadioGroup", () => {
    it("renders options and allows selection", () => {
      const handleChange = vi.fn();
      const options = [
        { label: "Option A", value: "a" },
        { label: "Option B", value: "b" },
      ];
      render(
        <Radio.Group
          id="radio-test"
          label="Choose"
          value="a"
          options={options}
          onChange={handleChange}
        />,
      );
      expect(screen.getByText("Choose")).toBeInTheDocument();
      expect(screen.getByText("Option A")).toBeInTheDocument();
      expect(screen.getByText("Option B")).toBeInTheDocument();

      fireEvent.click(screen.getByText("Option B"));
      expect(handleChange).toHaveBeenCalledWith("radio-test", "b");
    });
  });

  describe("Badge", () => {
    it("renders text with variant styles", () => {
      render(<Badge variant="success">Active</Badge>);
      expect(screen.getByText("Active")).toBeInTheDocument();
    });
  });

  describe("Input", () => {
    it("renders with label and handles value change", () => {
      const handleChange = vi.fn();
      render(
        <Input
          label="Username"
          placeholder="Enter username"
          onChange={handleChange}
        />,
      );
      expect(screen.getByText("Username")).toBeInTheDocument();
      const input = screen.getByPlaceholderText("Enter username");
      fireEvent.change(input, { target: { value: "john" } });
      expect(handleChange).toHaveBeenCalled();
    });

    it("displays error text when provided", () => {
      render(<Input error="Field required" />);
      expect(screen.getByText("Field required")).toBeInTheDocument();
    });
  });

  describe("Select", () => {
    it("renders select with options and handles selection", () => {
      const handleChange = vi.fn();
      const options = [
        { label: "Option 1", value: "1" },
        { label: "Option 2", value: "2" },
      ];
      render(
        <Select
          id="sel-1"
          label="Category"
          value="1"
          options={options}
          onChange={handleChange}
        />,
      );
      expect(screen.getByText("Category")).toBeInTheDocument();
      const select = screen.getByRole("combobox");
      fireEvent.change(select, { target: { value: "2" } });
      expect(handleChange).toHaveBeenCalled();
    });
  });

  describe("Table components", () => {
    it("renders table structure correctly", () => {
      render(
        <Table>
          <Thead>
            <Tr>
              <Th>Col 1</Th>
            </Tr>
          </Thead>
          <Tbody>
            <Tr>
              <Td>Cell 1</Td>
            </Tr>
          </Tbody>
        </Table>,
      );
      expect(screen.getByText("Col 1")).toBeInTheDocument();
      expect(screen.getByText("Cell 1")).toBeInTheDocument();
    });
  });

  describe("PageHeader", () => {
    it("renders title, breadcrumbs, and handles onBack", () => {
      const handleBack = vi.fn();
      render(
        <PageHeader
          title="Overview"
          breadcrumbs={[{ label: "Home" }, { label: "Dashboard" }]}
          onBack={handleBack}
          actions={<button>Action</button>}
        />,
      );
      expect(
        screen.getByRole("heading", { name: "Overview" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Home")).toBeInTheDocument();
      expect(screen.getByText("Dashboard")).toBeInTheDocument();
      expect(screen.getByText("Action")).toBeInTheDocument();

      const backBtn = screen.getByTitle("go_back_admin");
      fireEvent.click(backBtn);
      expect(handleBack).toHaveBeenCalledTimes(1);
    });
  });

  describe("Spinner", () => {
    it("renders loading spinner", () => {
      const { container } = render(<Spinner size="md" />);
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });
  });
});
