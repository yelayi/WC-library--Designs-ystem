/**
 * eBill Search & Switch flow: search → read-only preview → Back or Set as Active Biller → confirm.
 */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { EBillConfiguration } from "./EBillConfiguration";
import type { BillerSearchResult } from "./ebill/types/ebill.types";

// Stable objects: useEBillApi reloads the settings whenever t or toast changes, as in the app.
const { toast, translation } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
  translation: {
    language: "en",
    t: (key: string, vars?: Record<string, unknown>) =>
      vars ? `${key} ${Object.values(vars).join(" ")}` : key,
  },
}));

vi.mock("../language/LanguageContext", () => ({
  useTranslation: () => translation,
}));
vi.mock("./ToastContext", () => ({ useToast: () => toast }));
vi.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({ can: () => true, loginType: "admin" }),
}));
vi.mock("../hooks/useUnsavedChanges", () => ({
  default: () => ({
    handleCancel: vi.fn(),
    handleConfirm: vi.fn(),
    requestLeave: (fn: () => void) => fn(),
    showModal: false,
  }),
}));
vi.mock("./UnsavedChangesModal", () => ({ default: () => null }));
vi.mock("../services/ebillApi", () => ({
  ebillHealthCheck: vi.fn(async () => ({ status: 200 })),
}));
vi.mock("../services/services", () => ({
  loadEBillSettings: vi.fn(),
  createEBillSettings: vi.fn(),
  updateEBillSettings: vi.fn(),
}));
vi.mock("../services/ebill", () => ({
  loadSectors: vi.fn(async () => []),
  attachBillerAsset: vi.fn(),
  deleteBillerAsset: vi.fn(),
  getBillerAsset: vi.fn(() => new Promise(() => undefined)),
  getEBillProblemDetails: vi.fn(() => ({})),
}));

const GEBERIT: BillerSearchResult = {
  billerId: "41010000000000000",
  legalName: "Geberit AG",
  enterpriseId: "CHE-101.234.567",
  sector: "Manufacturing",
  details: {
    legalName: "Geberit AG",
    enterpriseIdentificationNumber: "CHE-101.234.567",
    sectorIds: ["Manufacturing"],
    accounts: [
      { iid: "41010", currencyCode: "CHF", accountNumber: { iban: "CH9300000000000000001" } },
    ],
  },
};
const SIKA: BillerSearchResult = {
  billerId: "41010000000223344",
  legalName: "Sika Schweiz AG",
  sector: "Chemicals",
};

const CURRENT = { legalName: "BX-IOM-01 AG", enterpriseIdentificationNumber: "CHE-123.456.789" };

const renderForm = (props: Partial<React.ComponentProps<typeof EBillConfiguration>> = {}) =>
  render(
    <EBillConfiguration
      entityId=""
      mdm_service_id={0}
      isAdmin
      initialData={CURRENT}
      {...props}
    />,
  );

const legalName = () => screen.getByLabelText(/^legal_name/) as HTMLInputElement;

const searchFor = async (query: string) => {
  fireEvent.click(screen.getByRole("button", { name: "search_and_switch" }));
  fireEvent.change(await screen.findByPlaceholderText("enter_company_name_or_biller_id"), {
    target: { value: query },
  });
  fireEvent.click(screen.getByRole("button", { name: "search" }));
};

describe("EBillConfiguration Search & Switch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("is off unless onSearchBillers is given", async () => {
    renderForm();
    await waitFor(() => expect(legalName().value).toBe("BX-IOM-01 AG"));
    expect(screen.queryByRole("button", { name: "search_and_switch" })).toBeNull();
  });

  it("asks for a query before searching", async () => {
    const onSearchBillers = vi.fn(async () => [GEBERIT]);
    renderForm({ onSearchBillers });
    await searchFor("   ");
    expect(await screen.findByText("biller_search_query_required")).toBeInTheDocument();
    expect(onSearchBillers).not.toHaveBeenCalled();
  });

  it("shows a single match read-only, and Back restores the current biller", async () => {
    renderForm({ onSearchBillers: async () => [GEBERIT], onSwitchBiller: vi.fn() });
    await waitFor(() => expect(legalName().value).toBe("BX-IOM-01 AG"));

    await searchFor("geberit");
    await waitFor(() => expect(legalName().value).toBe("Geberit AG"));
    expect(legalName()).toBeDisabled();
    expect(screen.getByText("read_only_view")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Manufacturing" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "back" }));
    await waitFor(() => expect(legalName().value).toBe("BX-IOM-01 AG"));
    expect(screen.queryByText("read_only_view")).toBeNull();
  });

  it("lists several matches and opens the one picked", async () => {
    renderForm({ onSearchBillers: async () => [GEBERIT, SIKA] });
    await searchFor("ag");
    expect(await screen.findByText("billers_found 2")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "view" })[1]);
    await waitFor(() => expect(legalName().value).toBe("Sika Schweiz AG"));
    // Without onSwitchBiller the biller can only be viewed.
    expect(screen.queryByRole("button", { name: "set_as_active_biller" })).toBeNull();
  });

  it("reports no match", async () => {
    renderForm({ onSearchBillers: async () => [] });
    await searchFor("nobody");
    expect(await screen.findByText("no_biller_found")).toBeInTheDocument();
  });

  it("switches after confirmation and shows the new active biller", async () => {
    const onSwitchBiller = vi.fn(async (b: BillerSearchResult) => b.details);
    renderForm({ onSearchBillers: async () => [GEBERIT], onSwitchBiller });
    await searchFor("geberit");
    fireEvent.click(await screen.findByRole("button", { name: "set_as_active_biller" }));

    expect(await screen.findByText(/^switch_active_biller_message Geberit AG/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "yes_switch" }));

    await waitFor(() => expect(onSwitchBiller).toHaveBeenCalledWith(GEBERIT));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("biller_switched_successfully Geberit AG"),
    );
    expect(legalName().value).toBe("Geberit AG");
    expect(screen.queryByText("read_only_view")).toBeNull();
  });

  it("keeps the preview when the switch fails", async () => {
    const onSwitchBiller = vi.fn(async () => {
      throw new Error("network");
    });
    renderForm({ onSearchBillers: async () => [GEBERIT], onSwitchBiller });
    await searchFor("geberit");
    fireEvent.click(await screen.findByRole("button", { name: "set_as_active_biller" }));
    fireEvent.click(await screen.findByRole("button", { name: "yes_switch" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("biller_switch_failed"));
    expect(screen.getByText("read_only_view")).toBeInTheDocument();
  });

  it("can be opened from outside (controlled)", async () => {
    const onSearchOpenChange = vi.fn();
    renderForm({ onSearchBillers: async () => [GEBERIT], searchOpen: true, onSearchOpenChange });
    expect(screen.queryByRole("button", { name: "search_and_switch" })).toBeNull();
    expect(await screen.findByPlaceholderText("enter_company_name_or_biller_id")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "cancel" }));
    expect(onSearchOpenChange).toHaveBeenCalledWith(false);
  });
});
