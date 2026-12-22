import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, Mock } from "vitest";
import "@testing-library/jest-dom";
import ProfilePage from "./ProfilePage";
import { updateTenantUser, getMe } from "../services/userService";
import { updateEntityUser } from "../services/cdm";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "./ToastContext";

vi.mock("../services/userService", () => ({
  updateTenantUser: vi.fn(),
  getMe: vi.fn(),
}));

vi.mock("../services/cdm", () => ({
  updateEntityUser: vi.fn(),
}));

vi.mock("../contexts/AuthContext", () => ({
  useAuth: vi.fn(),
}));

vi.mock("./ToastContext", () => ({
  useToast: vi.fn(() => ({ error: vi.fn(), success: vi.fn() })),
}));

const mockSetLanguage = vi.fn();
vi.mock("../language/LanguageContext", () => ({
  useTranslation: vi.fn(() => ({
    t: (key: string) => key,
    language: "en",
    setLanguage: mockSetLanguage,
  })),
}));

describe("ProfilePage Component", () => {
  const mockToast = { error: vi.fn(), success: vi.fn() };
  const mockOnBack = vi.fn();
  const mockRefetchAuth = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    (useAuth as Mock).mockReturnValue({
      loginType: "admin",
      can: vi.fn().mockReturnValue(true),
      refetchAuth: mockRefetchAuth,
    });
    (useToast as Mock).mockReturnValue(mockToast);
  });

  const adminUser = {
    id: "user-1",
    firstName: "John",
    lastName: "Doe",
    email: "john@example.com",
    role: "Admin",
    language: "en",
  };

  const tenantUser = {
    entityuser_identity_id: "eu-1",
    fk_mdm_entity_id: "ent-1",
    firstName: "Jane",
    lastName: "Smith",
    email: "jane@example.com",
    role: "User",
    language: "de",
  };

  it("renders user details correctly", () => {
    render(
      <ProfilePage user={adminUser} loginType="admin" onBack={mockOnBack} />,
    );

    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByDisplayValue("John")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Doe")).toBeInTheDocument();
    expect(screen.getByDisplayValue("john@example.com")).toBeInTheDocument();
    expect(screen.getByDisplayValue("english_us")).toBeInTheDocument(); // because value='en' maps to english_us text via option children
  });

  it("handles admin profile update", async () => {
    render(
      <ProfilePage user={adminUser} loginType="admin" onBack={mockOnBack} />,
    );

    const firstNameInput = screen.getByDisplayValue("John");
    fireEvent.change(firstNameInput, { target: { value: "Johnny" } });

    fireEvent.click(screen.getByRole("button", { name: "save_changes" }));

    await waitFor(() => {
      expect(updateTenantUser).toHaveBeenCalledWith(
        "user-1",
        expect.objectContaining({
          firstName: "Johnny",
          lastName: "Doe",
          language: "en",
        }),
      );
      expect(mockRefetchAuth).toHaveBeenCalled();
      expect(mockToast.success).toHaveBeenCalledWith(
        "profile_updated_successfully",
      );
    });
  });

  it("handles tenant profile update", async () => {
    (useAuth as Mock).mockReturnValue({
      loginType: "user",
      can: vi.fn().mockReturnValue(true),
      refetchAuth: mockRefetchAuth,
    });

    render(
      <ProfilePage user={tenantUser} loginType="user" onBack={mockOnBack} />,
    );

    const lastNameInput = screen.getByDisplayValue("Smith");
    fireEvent.change(lastNameInput, { target: { value: "Doe" } });

    fireEvent.click(screen.getByRole("button", { name: "save_changes" }));

    await waitFor(() => {
      expect(updateEntityUser).toHaveBeenCalledWith(
        "ent-1",
        "eu-1",
        expect.objectContaining({
          firstName: "Jane",
          lastName: "Doe",
          language: "de",
        }),
      );
      expect(mockRefetchAuth).toHaveBeenCalled();
    });
  });

  it("shows error toast when required fields are missing", async () => {
    render(
      <ProfilePage user={adminUser} loginType="admin" onBack={mockOnBack} />,
    );

    const firstNameInput = screen.getByDisplayValue("John");
    fireEvent.change(firstNameInput, { target: { value: "" } });

    fireEvent.click(screen.getByRole("button", { name: "save_changes" }));

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith(
        expect.stringContaining("please_fill_required_fields"),
      );
      expect(updateTenantUser).not.toHaveBeenCalled();
    });
  });

  it("calls onBack when discard changes is clicked", () => {
    render(
      <ProfilePage user={adminUser} loginType="admin" onBack={mockOnBack} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "discard_changes" }));
    expect(mockOnBack).toHaveBeenCalled();
  });
});
