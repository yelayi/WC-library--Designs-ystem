import { describe, it, expect, vi } from "vitest";
import {
  getValidationErrors,
  normalizeFieldKey,
  getBrandingFieldKey,
  mapLanguageLabelToTab,
} from "./ebillValidation";
import { EBillData } from "../types/ebill.types";
import { createEmptyFormData } from "../hooks/useEBillForm";

describe("ebillValidation", () => {
  const mockTranslate = vi.fn((key: string) => key);

  describe("normalizeFieldKey", () => {
    it("replaces dots with underscores", () => {
      expect(normalizeFieldKey("address.streetName")).toBe(
        "address_streetName",
      );
      expect(normalizeFieldKey("nested.field.path")).toBe("nested_field_path");
    });
  });

  describe("getBrandingFieldKey", () => {
    it("prefixes language and normalizes path", () => {
      expect(getBrandingFieldKey("GERMAN", "phone.nationalNumber")).toBe(
        "GERMAN_phone_nationalNumber",
      );
    });
  });

  describe("mapLanguageLabelToTab", () => {
    it("maps correctly", () => {
      expect(mapLanguageLabelToTab("German")).toBe("GERMAN");
      expect(mapLanguageLabelToTab("French")).toBe("FRENCH");
      expect(mapLanguageLabelToTab("Italian")).toBe("ITALIAN");
      expect(mapLanguageLabelToTab("English")).toBe("ENGLISH");
      expect(mapLanguageLabelToTab("Unknown")).toBe("ENGLISH");
    });
  });

  describe("getValidationErrors - DETAILS tab", () => {
    const baseData: EBillData = {
      ...createEmptyFormData(),
      legalName: "Test Legal Name",
      language: "English",
      sector: "Sector A",
      accounts: [
        {
          id: "1",
          iban: "CH1234567890123456789",
          accountNumber: { iban: "CH1234567890123456789" },
          iid: "12345",
          currencyCode: "CHF",
          currency: "CHF",
          fileBase64: "data:application/pdf;base64,JVBERi0xLjc...",
        },
      ],
    };

    it("returns no errors for valid data", () => {
      const errors = getValidationErrors({
        data: baseData,
        t: mockTranslate,
        activeTab: "DETAILS",
        activeLang: "ENGLISH",
        isAdmin: false,
      });
      expect(errors).toEqual({});
    });

    it("validates proof of authorization file is required for user side (!isAdmin)", () => {
      const dataWithoutFile = {
        ...baseData,
        accounts: [
          {
            ...baseData.accounts[0],
            fileBase64: "",
            sampleFilePath: undefined,
          },
        ],
      };
      const errors = getValidationErrors({
        data: dataWithoutFile,
        t: mockTranslate,
        activeTab: "DETAILS",
        activeLang: "ENGLISH",
        isAdmin: false,
      });
      expect(errors["fileBase64_0"]).toBe("proof_of_authorization_required");
    });

    it("does not require proof of authorization file for admin side (isAdmin)", () => {
      const dataWithoutFile = {
        ...baseData,
        accounts: [
          {
            ...baseData.accounts[0],
            fileBase64: "",
            sampleFilePath: undefined,
          },
        ],
      };
      const errors = getValidationErrors({
        data: dataWithoutFile,
        t: mockTranslate,
        activeTab: "DETAILS",
        activeLang: "ENGLISH",
        isAdmin: true,
      });
      expect(errors["fileBase64_0"]).toBeUndefined();
    });

    it("validates missing required base fields", () => {
      const invalidData = {
        ...baseData,
        legalName: "",
        language: "",
        sector: "",
      };
      const errors = getValidationErrors({
        data: invalidData,
        t: mockTranslate,
        activeTab: "DETAILS",
        activeLang: "ENGLISH",
        isAdmin: false,
      });
      expect(errors.legalName).toBeDefined();
      expect(errors.language).toBeDefined();
      expect(errors.sector).toBeDefined();
    });

    it("validates enterprise ID if provided", () => {
      const invalidData = { ...baseData, enterpriseId: "invalid-id" };
      const errors = getValidationErrors({
        data: invalidData,
        t: mockTranslate,
        activeTab: "DETAILS",
        activeLang: "ENGLISH",
        isAdmin: false,
      });
      expect(errors.enterpriseId).toBeDefined(); // Schema validation handles this
    });

    it("validates accounts and restricts to CHF currency", () => {
      const invalidData = {
        ...baseData,
        accounts: [{ ...baseData.accounts[0], currencyCode: "EUR" }],
      };
      const errors = getValidationErrors({
        data: invalidData,
        t: mockTranslate,
        activeTab: "DETAILS",
        activeLang: "ENGLISH",
        isAdmin: false,
      });
      expect(errors["currency_0"]).toBe("only_chf_allowed");
    });

    it("validates admin specific fields when isAdmin is true", () => {
      const invalidData = {
        ...baseData,
        billRecipientSubscriptionStatus: "",
        monthlySubmissionLimit: -1,
      };

      let errors = getValidationErrors({
        data: invalidData,
        t: mockTranslate,
        activeTab: "DETAILS",
        activeLang: "ENGLISH",
        isAdmin: true,
      });

      expect(errors.billRecipientSubscriptionStatus).toBeDefined();
      expect(errors.monthlySubmissionLimit).toBe("min_value_0");

      invalidData.monthlySubmissionLimit = 2147483648; // MAX_INT32 + 1
      errors = getValidationErrors({
        data: invalidData,
        t: mockTranslate,
        activeTab: "DETAILS",
        activeLang: "ENGLISH",
        isAdmin: true,
      });
      expect(errors.monthlySubmissionLimit).toBe("max_value_exceeded");
    });
  });

  describe("getValidationErrors - BRANDING tab", () => {
    const baseData = createEmptyFormData();
    baseData.language = "English";

    it("always validates all fields for the default language", () => {
      // Default language is English. None of the fields are touched.
      const errors = getValidationErrors({
        data: baseData,
        t: mockTranslate,
        activeTab: "BRANDING",
        activeLang: "ENGLISH",
        isAdmin: false,
        touchedFields: {},
        dirtyFields: {},
        submitAttempted: false,
      });

      // Display name and address fields are required for the default language branding
      expect(errors["ENGLISH_displayName"]).toBeDefined();
      expect(errors["ENGLISH_emailAddress"]).toBeUndefined();
      expect(errors["ENGLISH_address_streetName"]).toBeDefined();
    });

    it("only validates touched/dirty fields for non-default language", () => {
      // German is not the default language.
      const errors = getValidationErrors({
        data: baseData,
        t: mockTranslate,
        activeTab: "BRANDING",
        activeLang: "GERMAN",
        isAdmin: false,
        touchedFields: { GERMAN_displayName: true },
        dirtyFields: {},
        submitAttempted: false,
      });

      // It should only validate displayName since it's touched. Email shouldn't be validated.
      expect(errors["GERMAN_displayName"]).toBeDefined();
      expect(errors["GERMAN_emailAddress"]).toBeUndefined();
    });

    it("validates all fields for non-default language if submitAttempted is true", () => {
      const errors = getValidationErrors({
        data: baseData,
        t: mockTranslate,
        activeTab: "BRANDING",
        activeLang: "GERMAN",
        isAdmin: false,
        touchedFields: {},
        dirtyFields: {},
        submitAttempted: true,
      });

      expect(errors["GERMAN_displayName"]).toBeDefined();
      expect(errors["GERMAN_address_streetName"]).toBeDefined();
      expect(errors["GERMAN_emailAddress"]).toBeUndefined();
    });

    it("validates nationalNumber is required if countryCode is provided", () => {
      const dataWithPhone = {
        ...baseData,
        localizedData: {
          ...baseData.localizedData,
          ENGLISH: {
            ...baseData.localizedData.ENGLISH,
            phone: { countryCode: "+41" },
          },
        },
      };

      const errors = getValidationErrors({
        data: dataWithPhone,
        t: mockTranslate,
        activeTab: "BRANDING",
        activeLang: "ENGLISH", // Default language, so fields are always validated
        isAdmin: false,
      });

      expect(errors["ENGLISH_phone_nationalNumber"]).toBe("required_field");
    });

    it("validates nationalNumber requires minimum 8 digits when fewer than 8 digits are provided", () => {
      const dataWithShortPhone = {
        ...baseData,
        localizedData: {
          ...baseData.localizedData,
          ENGLISH: {
            ...baseData.localizedData.ENGLISH,
            phone: { countryCode: "41", nationalNumber: "1234567" },
          },
        },
      };

      const errors = getValidationErrors({
        data: dataWithShortPhone,
        t: mockTranslate,
        activeTab: "BRANDING",
        activeLang: "ENGLISH",
        isAdmin: false,
      });

      expect(errors["ENGLISH_phone_nationalNumber"]).toBe(
        "phone_number_min_length",
      );
    });

    it("validates nationalNumber fails when formatting characters leave fewer than 8 digits", () => {
      const dataWithShortFormattedPhone = {
        ...baseData,
        localizedData: {
          ...baseData.localizedData,
          ENGLISH: {
            ...baseData.localizedData.ENGLISH,
            phone: { countryCode: "41", nationalNumber: "044-1234" },
          },
        },
      };

      const errors = getValidationErrors({
        data: dataWithShortFormattedPhone,
        t: mockTranslate,
        activeTab: "BRANDING",
        activeLang: "ENGLISH",
        isAdmin: false,
      });

      expect(errors["ENGLISH_phone_nationalNumber"]).toBe(
        "phone_number_min_length",
      );
    });

    it("passes validation when nationalNumber has at least 8 digits", () => {
      const dataWithValidPhone = {
        ...baseData,
        localizedData: {
          ...baseData.localizedData,
          ENGLISH: {
            ...baseData.localizedData.ENGLISH,
            phone: { countryCode: "41", nationalNumber: "12345678" },
          },
        },
      };

      const errors = getValidationErrors({
        data: dataWithValidPhone,
        t: mockTranslate,
        activeTab: "BRANDING",
        activeLang: "ENGLISH",
        isAdmin: false,
      });

      expect(errors["ENGLISH_phone_nationalNumber"]).toBeUndefined();
    });

    it("validates emailAddress format when provided", () => {
      const dataWithInvalidEmail = {
        ...baseData,
        localizedData: {
          ...baseData.localizedData,
          ENGLISH: {
            ...baseData.localizedData.ENGLISH,
            emailAddress: "invalid-email",
          },
        },
      };

      const errors = getValidationErrors({
        data: dataWithInvalidEmail,
        t: mockTranslate,
        activeTab: "BRANDING",
        activeLang: "ENGLISH",
        isAdmin: false,
      });

      expect(errors["ENGLISH_emailAddress"]).toBe("invalid_email_format");

      const dataWithValidEmail = {
        ...baseData,
        localizedData: {
          ...baseData.localizedData,
          ENGLISH: {
            ...baseData.localizedData.ENGLISH,
            emailAddress: "valid@example.com",
          },
        },
      };

      const validErrors = getValidationErrors({
        data: dataWithValidEmail,
        t: mockTranslate,
        activeTab: "BRANDING",
        activeLang: "ENGLISH",
        isAdmin: false,
      });

      expect(validErrors["ENGLISH_emailAddress"]).toBeUndefined();
    });
  });
});
