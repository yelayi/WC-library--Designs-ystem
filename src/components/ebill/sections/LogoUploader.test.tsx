import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import "@testing-library/jest-dom";
import { LogoUploader } from "./LogoUploader";
import { deleteBillerAsset, getBillerAsset } from "../../../services/ebill";

const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock("../../../language/LanguageContext", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("../../ToastContext", () => ({
  useToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
  }),
}));

vi.mock("../../../services/ebill", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../../services/ebill")>();
  return {
    ...actual,
    getBillerAsset: vi.fn(),
    deleteBillerAsset: vi.fn(),
  };
});

describe("LogoUploader", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders delete button after logo loads, calls deleteBillerAsset, clears image, and shows success toast", async () => {
    (getBillerAsset as any).mockResolvedValueOnce(
      new Blob(["fake-image"], { type: "image/png" }),
    );
    (deleteBillerAsset as any).mockResolvedValueOnce({ status: 204 });

    render(
      <LogoUploader
        activeLang="ENGLISH"
        billerId="biller-1"
        activeAssetId="asset-en-1"
        canEditLogo
        isUploadingActiveLogo={false}
        handleLogoFileChange={vi.fn()}
      />,
    );

    const logoImg = await screen.findByAltText("english logo");
    expect(logoImg).toBeInTheDocument();

    const deleteButton = screen.getByRole("button", { name: "delete_logo" });
    expect(deleteButton).toBeInTheDocument();

    fireEvent.click(deleteButton);

    await waitFor(() => {
      expect(deleteBillerAsset).toHaveBeenCalledWith("biller-1", "asset-en-1");
    });

    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith(
        "logo_deleted_successfully",
        { position: "bottom" },
      );
    });

    expect(screen.queryByAltText("english logo")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "delete_logo" }),
    ).not.toBeInTheDocument();
  });

  it("shows error toast and keeps image when deleteBillerAsset fails", async () => {
    (getBillerAsset as any).mockResolvedValueOnce(
      new Blob(["fake-image"], { type: "image/png" }),
    );
    (deleteBillerAsset as any).mockRejectedValueOnce(
      new Error("Delete failed"),
    );

    render(
      <LogoUploader
        activeLang="GERMAN"
        billerId="biller-2"
        activeAssetId="asset-de-1"
        canEditLogo
        isUploadingActiveLogo={false}
        handleLogoFileChange={vi.fn()}
      />,
    );

    await screen.findByAltText("german logo");

    const deleteButton = screen.getByRole("button", { name: "delete_logo" });
    fireEvent.click(deleteButton);

    await waitFor(() => {
      expect(deleteBillerAsset).toHaveBeenCalledWith("biller-2", "asset-de-1");
    });

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Delete failed", {
        position: "bottom",
      });
    });

    expect(screen.getByAltText("german logo")).toBeInTheDocument();
  });

  it("does not render delete button when no logo is loaded", () => {
    render(
      <LogoUploader
        activeLang="FRENCH"
        billerId="biller-3"
        canEditLogo={false}
        isUploadingActiveLogo={false}
        handleLogoFileChange={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "delete_logo" }),
    ).not.toBeInTheDocument();
  });
});
