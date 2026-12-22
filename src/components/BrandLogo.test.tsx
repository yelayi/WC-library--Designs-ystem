import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import "@testing-library/jest-dom";
import { BrandLogo } from "./BrandLogo";
import { ChannelType } from "../types";

describe("BrandLogo Component", () => {
  it("renders image when valid type matching logo exists", () => {
    render(<BrandLogo type={ChannelType.EBILL} size={24} />);
    const img = screen.getByRole("img");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("alt", "ebill logo");
    expect(img).toHaveAttribute("width", "24");
    expect(img).toHaveAttribute("height", "24");
  });

  it("renders specific logo by logoName if provided", () => {
    render(<BrandLogo type={ChannelType.API} logoName="print" />);
    const img = screen.getByRole("img");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("alt", "print logo");
  });

  it("handles EMAIL type fallback to emailinbound", () => {
    render(<BrandLogo type={ChannelType.EMAIL} />);
    const img = screen.getByRole("img");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("alt", "email logo");
  });

  it("renders fallback icon when logo is not found", () => {
    render(<BrandLogo type={"unknown" as ChannelType} />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    // Fallback renders SVG from lucide-react (Zap)
    const svg = document.querySelector("svg");
    expect(svg).toBeInTheDocument();
  });
});
