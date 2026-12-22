/**
 * Contract tests for the eBill form after the design-system migration.
 *
 * The API layer (useEBillApi → ebillPayloadMapper → services) only sees what the
 * sections pass to these handlers. These tests pin the exact field names and values,
 * so a visual change can never silently change the payload sent to the backend.
 */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { BillerDetailsSection } from "./BillerDetailsSection";
import { BrandingSection } from "./BrandingSection";
import { FooterActions } from "./FooterActions";
import { createEmptyFormData } from "../hooks/useEBillForm";
import { BILL_RECIPIENT_SUBSCRIPTION_STATUSES } from "../constants/ebill.constants";

vi.mock("../../../language/LanguageContext", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("../../ToastContext", () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));

vi.mock("../../../services/ebill", () => ({
  getBillerAsset: vi.fn(() => new Promise(() => undefined)),
  deleteBillerAsset: vi.fn(),
  getEBillProblemDetails: vi.fn(() => ({})),
}));

/** The form control whose label starts with the translation key (ignores tooltip triggers). */
const field = (key: string): HTMLElement => {
  const el = screen
    .getAllByLabelText(new RegExp(`^${key}`))
    .find((node) => ["INPUT", "SELECT", "TEXTAREA"].includes(node.tagName));
  if (!el) throw new Error(`No form control labelled ${key}`);
  return el;
};

const detailsHandlers = () => ({
  handleInputChange: vi.fn(),
  handleFocus: vi.fn(),
  handleBlur: vi.fn(),
  handleFinancialInterfaceChange: vi.fn(),
  handleFinancialFocus: vi.fn(),
  handleFinancialBlur: vi.fn(),
  addFinancialInterface: vi.fn(),
  removeFinancialInterface: vi.fn(),
});

const renderDetails = (
  overrides: Partial<React.ComponentProps<typeof BillerDetailsSection>> = {},
) => {
  const handlers = detailsHandlers();
  const formData = createEmptyFormData();
  render(
    <BillerDetailsSection
      formData={formData}
      errors={{}}
      shouldShowFieldError={() => false}
      loading={false}
      isAdmin
      sectors={[
        { id: "S1", localizedData: { eng: { name: "Retail" } } } as never,
      ]}
      activeAppLanguage="en"
      isEditEbillDisabled={false}
      {...handlers}
      {...overrides}
    />,
  );
  return { handlers, formData };
};

describe("eBill form ↔ API contract (BillerDetailsSection)", () => {
  it("text fields report the same field names and raw values", () => {
    const { handlers } = renderDetails();
    fireEvent.change(field("legal_name"), { target: { value: "Müller AG" } });
    expect(handlers.handleInputChange).toHaveBeenCalledWith(
      "legalName",
      "Müller AG",
    );

    fireEvent.change(field("enterprise_id"), { target: { value: "CHE-123" } });
    expect(handlers.handleInputChange).toHaveBeenCalledWith(
      "enterpriseId",
      "CHE-123",
    );

    fireEvent.focus(field("legal_name"));
    fireEvent.blur(field("legal_name"));
    expect(handlers.handleFocus).toHaveBeenCalledWith("legalName");
    expect(handlers.handleBlur).toHaveBeenCalledWith("legalName");
  });

  it("monthly limit still strips non-digits before it reaches the form state", () => {
    const { handlers } = renderDetails();
    fireEvent.change(field("monthly_submission_limit"), {
      target: { value: "1a2b3" },
    });
    expect(handlers.handleInputChange).toHaveBeenCalledWith(
      "monthlySubmissionLimit",
      "123",
    );
  });

  it("selects send the same option values (language, sector, direct debit, subscription)", () => {
    const { handlers } = renderDetails();
    fireEvent.change(field("default_language"), {
      target: { value: "German" },
    });
    expect(handlers.handleInputChange).toHaveBeenCalledWith(
      "language",
      "German",
    );

    fireEvent.change(field("sector"), { target: { value: "S1" } });
    expect(handlers.handleInputChange).toHaveBeenCalledWith("sector", "S1");
    expect(screen.getByRole("option", { name: "Retail" })).toBeInTheDocument();

    fireEvent.change(field("direct_debit_support"), {
      target: { value: "DISABLED" },
    });
    expect(handlers.handleInputChange).toHaveBeenCalledWith(
      "ebillDirectDebitSupport",
      "DISABLED",
    );

    fireEvent.change(field("subscription_status"), {
      target: { value: BILL_RECIPIENT_SUBSCRIPTION_STATUSES.NOT_ALLOWED },
    });
    expect(handlers.handleInputChange).toHaveBeenCalledWith(
      "billRecipientSubscriptionStatus",
      "NOT ALLOWED",
    );
  });

  it("switches send the same API values (ACTIVE/INACTIVE, yes/no)", () => {
    const { handlers, formData } = renderDetails();
    fireEvent.click(screen.getByRole("switch", { name: /^status/ }));
    expect(handlers.handleInputChange).toHaveBeenCalledWith(
      "status",
      formData.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
    );

    fireEvent.click(screen.getByRole("switch", { name: /create_pdf_a3/ }));
    expect(handlers.handleInputChange).toHaveBeenCalledWith(
      "create_pdf_a3",
      formData.create_pdf_a3 === "yes" ? "no" : "yes",
    );
  });

  it("admin-only fields stay hidden for non-admins", () => {
    renderDetails({ isAdmin: false });
    expect(
      screen.queryByLabelText(/monthly_submission_limit/),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("switch", { name: /^status/ }),
    ).not.toBeInTheDocument();
  });

  it("financial interface fields keep index + field name, and currency is upper-cased", () => {
    const { handlers } = renderDetails();
    fireEvent.change(field("iban"), { target: { value: "CH93 0076" } });
    expect(handlers.handleFinancialInterfaceChange).toHaveBeenCalledWith(
      0,
      "iban",
      "CH93 0076",
    );

    fireEvent.change(field("currency"), { target: { value: "chf" } });
    expect(handlers.handleFinancialInterfaceChange).toHaveBeenCalledWith(
      0,
      "currency",
      "CHF",
    );

    fireEvent.click(screen.getByRole("button", { name: "add" }));
    expect(handlers.addFinancialInterface).toHaveBeenCalledTimes(1);
  });

  it("proof-of-authorisation upload still stores the file as a base64 data URL", async () => {
    const { handlers } = renderDetails({ isAdmin: false });
    const file = new File(["%PDF-1.4"], "letter.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(field("proof_of_authorization"), {
      target: { files: [file] },
    });
    await waitFor(() =>
      expect(handlers.handleFinancialInterfaceChange).toHaveBeenCalledWith(
        0,
        "fileBase64",
        expect.stringMatching(/^data:application\/pdf;base64,/),
      ),
    );
  });

  it("non-PDF uploads are still ignored", async () => {
    const { handlers } = renderDetails({ isAdmin: false });
    const file = new File(["x"], "photo.png", { type: "image/png" });
    fireEvent.change(field("proof_of_authorization"), {
      target: { files: [file] },
    });
    await new Promise((r) => setTimeout(r, 20));
    expect(handlers.handleFinancialInterfaceChange).not.toHaveBeenCalledWith(
      0,
      "fileBase64",
      expect.anything(),
    );
  });

  it("disables every field while loading or without edit permission", () => {
    renderDetails({ isEditEbillDisabled: true });
    expect(field("legal_name")).toBeDisabled();
    expect(field("default_language")).toBeDisabled();
    expect(
      screen.getByRole("switch", { name: /create_pdf_a3/ }),
    ).toBeDisabled();
  });

  it("shows field errors only when the form says so", () => {
    renderDetails({
      errors: { legalName: "required_field" },
      shouldShowFieldError: (k) => k === "legalName",
    });
    expect(field("legal_name")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("required_field")).toBeInTheDocument();
  });
});

describe("eBill form ↔ API contract (BrandingSection)", () => {
  const brandingHandlers = {
    handleBrandingTabChange: vi.fn(),
    handleLogoFileChange: vi.fn(),
    handleBrandingChange: vi.fn(),
    handleBrandingBlur: vi.fn(),
  };

  beforeEach(() => vi.clearAllMocks());

  const renderBranding = () =>
    render(
      <BrandingSection
        formData={createEmptyFormData()}
        activeLang="GERMAN"
        uploadingLogoLang={null}
        errors={{}}
        shouldShowFieldError={() => false}
        loading={false}
        isEditEbillDisabled={false}
        {...brandingHandlers}
      />,
    );

  it("every branding field reports (language, field path, value)", () => {
    renderBranding();
    const cases: [string, string, string][] = [
      ["display_name", "displayName", "Müller"],
      ["email_address", "emailAddress", "a@b.ch"],
      ["website", "website", "https://m.ch"],
      ["phone_country_code", "phone.countryCode", "41"],
      ["phone_number", "phone.nationalNumber", "791234567"],
      ["street", "address.streetName", "Bahnhofstr."],
      ["building_number", "address.buildingNumber", "1"],
      ["postal_code", "address.postalCode", "8000"],
      ["city", "address.city", "Zürich"],
      ["country", "address.countryCode", "CH"],
    ];
    for (const [label, path, value] of cases) {
      fireEvent.change(field(label), { target: { value } });
      expect(brandingHandlers.handleBrandingChange).toHaveBeenCalledWith(
        "GERMAN",
        path,
        value,
      );
      fireEvent.blur(field(label));
      expect(brandingHandlers.handleBrandingBlur).toHaveBeenCalledWith(
        "GERMAN",
        path,
      );
    }
  });

  it("language tabs switch with the same language codes", () => {
    renderBranding();
    fireEvent.click(screen.getByRole("tab", { name: "french" }));
    expect(brandingHandlers.handleBrandingTabChange).toHaveBeenCalledWith(
      "FRENCH",
    );
  });
});

describe("eBill footer", () => {
  it("save & next and submit call the same handlers", () => {
    const handleSaveDetailsNext = vi.fn();
    const submitForm = vi.fn();
    const props = {
      setActiveTab: vi.fn(),
      loading: false,
      isEditMode: false,
      goBack: vi.fn(),
      handleSaveDetailsNext,
      submitForm,
    };
    const { rerender } = render(
      <FooterActions activeTab="DETAILS" {...props} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "save_next" }));
    expect(handleSaveDetailsNext).toHaveBeenCalledTimes(1);

    rerender(<FooterActions activeTab="BRANDING" {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "create" }));
    expect(submitForm).toHaveBeenCalledTimes(1);
  });
});
