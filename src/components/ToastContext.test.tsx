import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import "@testing-library/jest-dom";
import { Toaster, toast, useToast } from "./ToastContext";

describe("ToastContext", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders without crashing when no toasts are present", () => {
    const { container } = render(<Toaster />);
    expect(container).toBeEmptyDOMElement();
  });

  it("displays a success toast", () => {
    render(<Toaster />);
    act(() => {
      toast.success("Operation successful");
    });

    expect(screen.getByText("Operation successful")).toBeInTheDocument();
  });

  it("displays an error toast", () => {
    render(<Toaster />);
    act(() => {
      toast.error("Operation failed");
    });

    expect(screen.getByText("Operation failed")).toBeInTheDocument();
  });

  it("displays an info toast", () => {
    render(<Toaster />);
    act(() => {
      toast.info("Some information");
    });

    expect(screen.getByText("Some information")).toBeInTheDocument();
  });

  it("removes toast after duration expires", () => {
    render(<Toaster />);
    act(() => {
      toast.success("Will disappear soon", { duration: 1000 });
    });

    expect(screen.getByText("Will disappear soon")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(screen.queryByText("Will disappear soon")).not.toBeInTheDocument();
  });

  it("allows manual dismissal of toast", () => {
    render(<Toaster />);
    act(() => {
      toast.success("Dismiss me");
    });

    expect(screen.getByText("Dismiss me")).toBeInTheDocument();

    const closeButtons = screen.getAllByRole("button");
    // The last button corresponds to the 'Dismiss me' toast we just added
    fireEvent.click(closeButtons[closeButtons.length - 1]);

    expect(screen.queryByText("Dismiss me")).not.toBeInTheDocument();
  });

  it("useToast hook returns the toast object", () => {
    let hookToast: typeof toast | undefined;
    const TestComponent = () => {
      hookToast = useToast();
      return null;
    };

    render(<TestComponent />);
    expect(hookToast).toBe(toast);
    expect(hookToast?.success).toBeDefined();
    expect(hookToast?.error).toBeDefined();
  });
});
