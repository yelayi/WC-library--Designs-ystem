import { renderHook, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, Mock } from "vitest";
import { useEBillApi, UseEBillApiProps } from "./useEBillApi";
import { ebillService } from "../services/ebill.service";
import { createEmptyFormData } from "./useEBillForm";
import { useToast } from "../../ToastContext";

vi.mock("../services/ebill.service", () => ({
  ebillService: {
    fetchSectors: vi.fn(),
    fetchEBillSettings: vi.fn(),
    createSettings: vi.fn(),
    updateSettings: vi.fn(),
    uploadLogo: vi.fn(),
    downloadLogo: vi.fn(),
    getProblemDetails: vi.fn().mockReturnValue({}),
  },
}));

vi.mock("../../ToastContext", () => ({
  useToast: vi.fn(),
}));

vi.mock("../../../language/LanguageContext", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe("useEBillApi Hook", () => {
  let baseProps: UseEBillApiProps;
  const mockToast = {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useToast as Mock).mockReturnValue(mockToast);
    (ebillService.fetchEBillSettings as Mock).mockResolvedValue({ data: null });

    baseProps = {
      entityId: "ent-1",
      mdm_service_id: 10,
      isAdmin: false,
      formData: createEmptyFormData(),
      setFormData: vi.fn(),
      touchedFields: {},
      setTouchedFields: vi.fn(),
      dirtyFields: {},
      setDirtyFields: vi.fn(),
      errors: {},
      setErrors: vi.fn(),
      activeTab: "DETAILS",
      setActiveTab: vi.fn(),
      activeLang: "ENGLISH",
      setActiveLang: vi.fn(),
      submitAttempted: false,
      setSubmitAttempted: vi.fn(),
      onSubmit: vi.fn(),
      onFinish: vi.fn(),
    };
  });

  it("fetches existing eBill settings on mount and populates form data", async () => {
    const mockApiResponse = {
      id: 99,
      legalName: "Globex Corp",
      enterpriseIdentificationNumber: "CHE123456789",
      accounts: [],
      localizedData: {},
    };

    (ebillService.fetchEBillSettings as Mock).mockResolvedValue({
      data: mockApiResponse,
    });

    const { result } = renderHook(() => useEBillApi(baseProps));

    expect(result.current.initialLoading).toBe(true);

    await waitFor(() => {
      expect(ebillService.fetchEBillSettings).toHaveBeenCalledWith("ent-1", 10);
      expect(result.current.initialLoading).toBe(false);
      expect(result.current.isEditMode).toBe(true);
      expect(result.current.settingsId).toBe(99);
      expect(result.current.hasExistingSettings).toBe(true);
      expect(baseProps.setFormData).toHaveBeenCalled();
    });
  });

  it("handles 404/no settings gracefully", async () => {
    (ebillService.fetchEBillSettings as Mock).mockRejectedValue({
      response: { status: 404 },
    });

    const { result } = renderHook(() => useEBillApi(baseProps));

    await waitFor(() => {
      expect(result.current.initialLoading).toBe(false);
      expect(result.current.isEditMode).toBe(false);
      expect(result.current.hasExistingSettings).toBe(false);
      expect(baseProps.setFormData).toHaveBeenCalled();
      expect(mockToast.error).not.toHaveBeenCalled();
    });
  });

  it("submits valid form data and creates new settings", async () => {
    const validData = createEmptyFormData();
    validData.legalName = "New Biller";
    validData.language = "English";
    validData.sector = "SEC-1";
    validData.accounts[0].currencyCode = "CHF";
    validData.accounts[0].iban = "CH1234567890123456789";
    validData.accounts[0].iid = "12345";
    validData.accounts[0].fileBase64 = "mock-base64-content";
    validData.localizedData.ENGLISH.displayName = "New Biller EN";
    validData.localizedData.ENGLISH.address = {
      streetName: "Main Street",
      buildingNumber: "1",
      postalCode: "1000",
      city: "Lausanne",
      countryCode: "CH",
    };

    baseProps.formData = validData;

    (ebillService.createSettings as Mock).mockResolvedValue({});
    (ebillService.fetchEBillSettings as Mock).mockResolvedValue({ data: null });

    const { result } = renderHook(() => useEBillApi(baseProps));

    await waitFor(() => {
      expect(result.current.initialLoading).toBe(false);
    });

    await act(async () => {
      await result.current.submitForm();
    });

    expect(baseProps.setSubmitAttempted).toHaveBeenCalledWith(true);
    expect(ebillService.createSettings).toHaveBeenCalled();
    expect(mockToast.success).toHaveBeenCalledWith(
      "ebill_settings_added_successfully",
    );
    expect(baseProps.onSubmit).toHaveBeenCalled();
    expect(baseProps.onFinish).toHaveBeenCalled();
  });

  it("blocks submit if validation fails", async () => {
    baseProps.formData = createEmptyFormData();
    (ebillService.fetchEBillSettings as Mock).mockResolvedValue({ data: null });

    const { result } = renderHook(() => useEBillApi(baseProps));

    await waitFor(() => {
      expect(result.current.initialLoading).toBe(false);
    });

    await act(async () => {
      await result.current.submitForm();
    });

    expect(ebillService.createSettings).not.toHaveBeenCalled();
    expect(baseProps.setErrors).toHaveBeenCalled();
  });

  it("populates form from initialData when entityId is a biller ID (BIID)", async () => {
    baseProps.entityId = "BIID0000000002";
    baseProps.initialData = {
      id: "BIID0000000002",
      legalName: "NWP Testbiller 01",
      accounts: [],
      localizedData: {},
    };

    const { result } = renderHook(() => useEBillApi(baseProps));

    await waitFor(() => {
      expect(ebillService.fetchEBillSettings).not.toHaveBeenCalled();
      expect(baseProps.setFormData).toHaveBeenCalledWith(
        expect.objectContaining({
          legalName: "NWP Testbiller 01",
          billerId: "BIID0000000002",
        }),
      );
      expect(result.current.isEditMode).toBe(true);
    });
  });
});
