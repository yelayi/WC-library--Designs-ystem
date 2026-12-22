import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import "@testing-library/jest-dom";
import InitialsAvatar from "./InitialsAvatar";

describe("InitialsAvatar Component", () => {
  it("renders image when avatarUrl is valid and not ui-avatars.com", () => {
    render(
      <InitialsAvatar
        name="Jane Doe"
        avatarUrl="https://example.com/avatar.png"
      />,
    );
    const img = screen.getByRole("img");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "https://example.com/avatar.png");
    expect(img).toHaveAttribute("alt", "Jane Doe");
  });

  it("renders initials when avatarUrl contains ui-avatars.com", () => {
    render(
      <InitialsAvatar
        name="Jane Doe"
        avatarUrl="https://ui-avatars.com/api/?name=Jane+Doe"
      />,
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("JD")).toBeInTheDocument();
  });

  it("renders two-letter initials for multi-word name", () => {
    render(<InitialsAvatar name="John Michael Doe" />);
    expect(screen.getByText("JD")).toBeInTheDocument();
  });

  it("renders first two letters uppercase for single-word name", () => {
    render(<InitialsAvatar name="Alice" />);
    expect(screen.getByText("AL")).toBeInTheDocument();
  });

  it("renders default US when name is empty or undefined", () => {
    render(<InitialsAvatar name="" />);
    expect(screen.getByText("US")).toBeInTheDocument();
  });

  it("hides image on error and reveals fallback initials", () => {
    const { container } = render(
      <InitialsAvatar
        name="Test User"
        avatarUrl="https://invalid-image-url.com/broken.png"
      />,
    );
    const img = screen.getByRole("img");
    fireEvent.error(img);
    expect(img).toHaveStyle({ display: "none" });
  });
});
