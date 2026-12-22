import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import "@testing-library/jest-dom";
import { ApiConfiguration } from "./ApiConfiguration";

describe("ApiConfiguration Component", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const mockProjects = [
    {
      id: "proj-1",
      name: "Project Alpha",
      clientId: "client-id-12345",
      created: "01/01/2026",
      lastUsed: "02/01/2026",
    },
  ];

  it("renders initial projects and endpoints", () => {
    render(<ApiConfiguration initialProjects={mockProjects} />);

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByText("Project Alpha")).toBeInTheDocument();
    expect(screen.getByText("client-id-12345")).toBeInTheDocument();
    expect(screen.getByText("API Reference")).toBeInTheDocument();
  });

  it("allows switching to create project form and adding a new project", () => {
    render(<ApiConfiguration initialProjects={mockProjects} />);

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    const newProjectBtn = screen.getByRole("button", { name: /new project/i });
    fireEvent.click(newProjectBtn);

    expect(
      screen.getByRole("heading", { name: "Create Project" }),
    ).toBeInTheDocument();
    const nameInput = screen.getByPlaceholderText("e.g. ERP Integration Prod");
    fireEvent.change(nameInput, { target: { value: "Beta Integration" } });

    const createBtn = screen.getByRole("button", { name: /create project/i });
    fireEvent.click(createBtn);

    expect(screen.getByText("Beta Integration")).toBeInTheDocument();
  });

  it("allows canceling creation form", () => {
    render(<ApiConfiguration initialProjects={mockProjects} />);

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    fireEvent.click(screen.getByRole("button", { name: /new project/i }));
    expect(
      screen.getByRole("heading", { name: "Create Project" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(screen.getByText("Project Alpha")).toBeInTheDocument();
  });

  it("handles project deletion when confirmed", () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);

    render(<ApiConfiguration initialProjects={mockProjects} />);

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    // Delete button with Trash2 icon
    const buttons = screen.getAllByRole("button");
    const deleteBtn = buttons.find((btn) =>
      btn.querySelector("svg.lucide-trash-2"),
    );
    if (deleteBtn) {
      fireEvent.click(deleteBtn);
      expect(screen.queryByText("Project Alpha")).not.toBeInTheDocument();
    }
  });

  it("copies client ID to clipboard", () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    });

    render(<ApiConfiguration initialProjects={mockProjects} />);

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    const copyBtn = screen.getByTitle("Copy Client ID");
    fireEvent.click(copyBtn);
    expect(writeTextMock).toHaveBeenCalledWith("client-id-12345");
  });
});
