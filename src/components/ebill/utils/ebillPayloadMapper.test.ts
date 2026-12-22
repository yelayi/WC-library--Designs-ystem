import { describe, it, expect } from "vitest";
import {
  mapBillerResponseToFormData,
  mapFormDataToPayload,
  extractLogoAssetId,
  mapLanguageCodeToLabel,
  mapLangLabelToApiCode,
} from "./ebillPayloadMapper";
import { BillerApiResponse, EBillData } from "../types/ebill.types";
import { createEmptyFormData } from "../hooks/useEBillForm";

describe("ebillPayloadMapper", () => {
  describe("extractLogoAssetId", () => {
    it("returns empty string for missing logo", () => {
      expect(extractLogoAssetId(null)).toBe("");
      expect(extractLogoAssetId(undefined)).toBe("");
    });

    it("returns the asset ID directly if string (non-url)", () => {
      expect(extractLogoAssetId("asset-123")).toBe("asset-123");
    });

    it("returns empty string if string is a URL", () => {
      expect(extractLogoAssetId("https://example.com/logo.png")).toBe("");
      expect(extractLogoAssetId("http://example.com/logo.png")).toBe("");
    });

    it("extracts assetId from object correctly", () => {
      expect(extractLogoAssetId({ assetId: "obj-1" })).toBe("obj-1");
      expect(extractLogoAssetId({ asset_id: "obj-2" })).toBe("obj-2");
      expect(extractLogoAssetId({ id: "obj-3" })).toBe("obj-3");
    });
  });

  describe("mapLanguageCodeToLabel & mapLangLabelToApiCode", () => {
    it("maps between API codes and display labels", () => {
      expect(mapLanguageCodeToLabel("ger")).toBe("German");
      expect(mapLangLabelToApiCode("German")).toBe("ger");

      expect(mapLanguageCodeToLabel("unknown" as any)).toBe("English"); // Defaults to english
      expect(mapLangLabelToApiCode("Unknown" as any)).toBe("eng"); // Defaults to english
    });
  });

  describe("mapBillerResponseToFormData", () => {
    it("returns default form data for empty response", () => {
      const data = mapBillerResponseToFormData(null);
      expect(data.legalName).toBe("");
      expect(data.language).toBe("English");
      expect(data.accounts.length).toBe(1); // Should create an empty account
      expect(data.accounts[0].currencyCode).toBe("CHF");
      expect(data.billRecipientSubscriptionStatus).toBe("ALLOWED");
    });

    it("maps full API response correctly", () => {
      const mockResponse: Partial<BillerApiResponse> = {
        id: "biller-1",
        legalName: "Acme Corp",
        enterpriseIdentificationNumber: "CHE123456789",
        language: "German",
        sectorIds: ["SEC-1"],
        billRecipientSubscriptionStatus: "NOT_ALLOWED",
        anomalyConfiguration: { monthlySubmissionLimit: 50 },
        create_pdf_a3: "yes",
        accounts: [
          {
            accountNumber: { iban: "CH111" },
            iid: "111",
            currencyCode: "CHF",
          },
          {
            accountNumber: { iban: "CH222" },
            iid: "222",
            currencyCode: "EUR",
          },
        ],
        localizedData: {
          defaultLanguage: "ger",
          ger: {
            displayName: "Acme DE",
            phone: { countryCode: "+41", nationalNumber: "123456" },
            logo: { assetId: "logo-1" },
          },
        },
      };

      const data = mapBillerResponseToFormData(mockResponse as any);

      expect(data.billerId).toBe("biller-1");
      expect(data.legalName).toBe("Acme Corp");
      expect(data.enterpriseId).toBe("CHE-123.456.789"); // formatted display
      expect(data.language).toBe("German");
      expect(data.sector).toBe("SEC-1");
      expect(data.billRecipientSubscriptionStatus).toBe("NOT_ALLOWED");
      expect(data.monthlySubmissionLimit).toBe(50);
      expect(data.create_pdf_a3).toBe("yes");
      expect(data.ebillDirectDebitSupport).toBe("ENABLED");

      expect(data.accounts.length).toBe(2);
      expect(data.accounts[0].iban).toBe("CH111");
      expect(data.accounts[1].currencyCode).toBe("EUR");

      expect(data.localizedData.GERMAN.displayName).toBe("Acme DE");
      expect(data.localizedData.GERMAN.assetId).toBe("logo-1");
      expect(data.localizedData.GERMAN.phone?.countryCode).toBe("+41");

      // Other languages should be initialized empty
      expect(data.localizedData.ENGLISH.displayName).toBe("");
    });

    it("sets status to ACTIVE when is_active is true, and INACTIVE when false", () => {
      const activeData = mapBillerResponseToFormData({
        is_active: true,
      } as any);
      expect(activeData.status).toBe("ACTIVE");

      const inactiveData = mapBillerResponseToFormData({
        is_active: false,
      } as any);
      expect(inactiveData.status).toBe("INACTIVE");

      const activePassed = mapBillerResponseToFormData(
        { status: "INACTIVE" } as any,
        true,
      );
      expect(activePassed.status).toBe("ACTIVE");

      const inactivePassed = mapBillerResponseToFormData(
        { status: "ACTIVE" } as any,
        false,
      );
      expect(inactivePassed.status).toBe("INACTIVE");
    });
  });

  describe("mapFormDataToPayload", () => {
    it("creates correct API payload from form data", () => {
      const baseData = createEmptyFormData();
      baseData.billerId = "biller-2";
      baseData.legalName = "Globex";
      baseData.enterpriseId = "CHE-987.654.321";
      baseData.language = "French";
      baseData.sector = "SEC-2";
      baseData.status = "ACTIVE";

      // Set English (non-default) branding with display name
      baseData.localizedData.ENGLISH.displayName = "Globex EN";

      // Set French (default) branding
      baseData.localizedData.FRENCH.displayName = "Globex FR";
      baseData.localizedData.FRENCH.emailAddress = "contact@globex.fr";

      // Set German (empty, should be ignored)
      baseData.localizedData.GERMAN.displayName = "";

      const payload = mapFormDataToPayload(baseData);

      expect(payload.id).toBe("biller-2");
      expect(payload.legalName).toBe("Globex");
      expect(payload.enterpriseIdentificationNumber).toBe("CHE987654321"); // normalized!
      expect(payload.status).toBe("ACTIVE");
      expect(payload.localizedData.defaultLanguage).toBe("fre");

      // Accounts mapped correctly
      expect(payload.accounts.length).toBe(1);

      // Should include French (default) and English (has displayName)
      expect(payload.localizedData.fre).toBeDefined();
      expect(payload.localizedData.fre.emailAddress).toBe("contact@globex.fr");

      expect(payload.localizedData.eng).toBeDefined();
      expect(payload.localizedData.eng.displayName).toBe("Globex EN");

      // Should omit German because displayName is empty and it's not the default
      expect(payload.localizedData.ger).toBeUndefined();
    });

    it("correctly structures phone and address payloads", () => {
      const data = createEmptyFormData();
      data.language = "English";
      data.localizedData.ENGLISH.displayName = "Acme";

      // Partial phone should be omitted
      data.localizedData.ENGLISH.phone = { countryCode: "+1" };

      // Partial address should be included
      data.localizedData.ENGLISH.address = {
        city: "New York",
        countryCode: "US",
      };

      // Logo asset ID
      data.localizedData.ENGLISH.assetId = "asset-999";

      const payload = mapFormDataToPayload(data);

      const englishEntry = payload.localizedData.eng;
      expect(englishEntry?.phone).toBeUndefined(); // Omitted because nationalNumber is missing
      expect(englishEntry?.address).toEqual({
        city: "New York",
        countryCode: "US",
      });
      expect(englishEntry?.logo).toEqual({ assetId: "asset-999" });
    });

    it("handles ebillDirectDebitSupport and is_admin in payload", () => {
      const data = createEmptyFormData();
      data.ebillDirectDebitSupport = "DISABLED";
      const payload = mapFormDataToPayload(data, true);
      expect(payload.ebillDirectDebitSupport).toBe("DISABLED");
      expect(payload.is_admin).toBe(true);

      const payloadFalse = mapFormDataToPayload(data, false);
      expect(payloadFalse.is_admin).toBe(false);
    });
  });
});
