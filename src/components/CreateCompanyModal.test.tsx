import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CreateCompanyModal } from "./CreateCompanyModal";
import { updateCompany } from "../services/endpoints/cdm";

vi.mock("../services/endpoints/cdm", () => ({
  createCompany: vi.fn(),
  updateCompany: vi.fn(),
}));

describe("CreateCompanyModal", () => {
  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();
  const mockToast = { success: vi.fn(), error: vi.fn() };
  const mockT = (key: string) => key;

  const existingCompany = {
    customerName1: "Acme AG",
    customerName2: "AG",
    taxNumber: "CHE-123.456.789",
    streetName: "Bahnhofstrasse 1",
    ordinalNumber: 1,
    streetPostalCode: "8001",
    cityName: "Zurich",
    countryCode: "CH",
    emailAddress: "info@acme.ch",
    phoneNumber: "+41445556677",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (updateCompany as any).mockResolvedValue({ data: { ok: true } });
  });

  it("prefills fields in edit mode and submits via PUT updateCompany", async () => {
    render(
      <CreateCompanyModal
        isOpen={true}
        onClose={mockOnClose}
        onSuccess={mockOnSuccess}
        isEdit={true}
        companyId="comp-123"
        initialData={existingCompany}
        title="Edit Organization"
        t={mockT}
        toast={mockToast}
      />,
    );

    const nameInput = screen.getByLabelText(/customer_name_1/i) as HTMLInputElement;
    expect(nameInput.value).toBe("Acme AG");
    expect((screen.getByLabelText(/tax_number/i) as HTMLInputElement).value).toBe(
      "CHE-123.456.789",
    );

    fireEvent.change(nameInput, { target: { value: "Acme Updated AG" } });
    fireEvent.click(screen.getByRole("button", { name: "save" }));

    await waitFor(() => {
      expect(updateCompany).toHaveBeenCalledWith(
        expect.objectContaining({
          customerName1: "Acme Updated AG",
          customerName2: "AG",
          taxNumber: "CHE-123.456.789",
        }),
        "comp-123",
      );
      expect(mockOnSuccess).toHaveBeenCalled();
      expect(mockOnClose).toHaveBeenCalled();
      expect(mockToast.success).toHaveBeenCalledWith(
        "company_updated_successfully",
      );
    });
  });

  it("closes without unsaved prompt when no edit fields were modified", () => {
    render(
      <CreateCompanyModal
        isOpen={true}
        onClose={mockOnClose}
        isEdit={true}
        companyId="comp-123"
        initialData={existingCompany}
        title="Edit Organization"
        t={mockT}
        toast={mockToast}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "cancel" }));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });
});
