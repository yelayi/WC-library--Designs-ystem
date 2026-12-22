import {
  // EBillData,
  BillerApiResponse,
  BillerApiLanguageCode,
  BillerApiLocalizedEntry,
} from "../components/ebill/types/ebill.types";
import apiClient from "./api";
import { fetchApi, resolveApiUrl } from "./apiClient"; // Import apiClient functions

// Mock database to simulate backend storage
let mockBillerApiPayload: BillerApiPayload | null = null;

// Added id for update operations, as requested.
export type BillerApiPayload = {
  id?: string | number;
  status: string;
  legalName: string;
  enterpriseIdentificationNumber: string;
  billRecipientSubscriptionStatus: string;
  localizedData: {
    defaultLanguage: BillerApiLanguageCode;
    ger: BillerApiLocalizedEntry;
    fre: BillerApiLocalizedEntry;
    ita: BillerApiLocalizedEntry;
    eng: BillerApiLocalizedEntry;
  };
  sectorIds: string[];
  allowedToSubmitDonationInquiries: boolean;
  ebillDirectDebitSupport: string;
  billerDirectSubscriptionSupport: string;
  certificationIds: string[];
  accounts: Array<{
    accountNumber: {
      iban: string;
    };
    iid: string;
    qrIbanAccountSupplement: string;
    currencyCode: string;
  }>;
  anomalyConfiguration: Record<string, any>;
};

/**
 * Simulates fetching eBill configuration details from an API.
 * Note: This mock currently returns a BillerApiResponse, which is then mapped
 * to EBillData in the component.
 * @param apiUrl The base URL for the API (ignored in mock).
 * @returns A promise resolving to an object containing data or an error.
 */
export const getBillerDetails = async (
  apiUrl?: string,
): Promise<{ data: BillerApiResponse | null; error: string | null }> => {
  console.log(`[Mock API] Fetching eBill details from: ${apiUrl}`);
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  console.log(
    `[API Service] Fetching eBill details from: ${resolvedApiUrl}/ebill/biller`,
  );

  if (resolvedApiUrl) {
    try {
      const response = await fetchApi<BillerApiResponse>(
        `${resolvedApiUrl}/ebill/biller`,
      );
      return response;
    } catch (error: any) {
      console.error("Error fetching biller details:", error);
      return {
        data: null,
        error: error.message || "Failed to fetch biller details",
      };
    }
  }
  return new Promise((resolve) => {
    setTimeout(() => {
      if (mockBillerApiPayload) {
        // Simulate mapping from BillerApiPayload to BillerApiResponse for the mock response
        const response: BillerApiResponse = {
          legalName: mockBillerApiPayload.legalName,
          enterpriseIdentificationNumber:
            mockBillerApiPayload.enterpriseIdentificationNumber,
          billRecipientSubscriptionStatus:
            mockBillerApiPayload.billRecipientSubscriptionStatus,
          sectorIds: mockBillerApiPayload.sectorIds,
          localizedData: {
            defaultLanguage: mockBillerApiPayload.localizedData.defaultLanguage,
            ger: mockBillerApiPayload.localizedData.ger,
            fre: mockBillerApiPayload.localizedData.fre, // Corrected to use localizedData.fre
            ita: mockBillerApiPayload.localizedData.ita,
            eng: mockBillerApiPayload.localizedData.eng,
          },
          accounts: mockBillerApiPayload.accounts.map((acc) => ({
            iid: acc.iid,
            currencyCode: acc.currencyCode, // Corrected to use currencyCode
            accountNumber: { iban: acc.accountNumber.iban },
          })),
        };
        resolve({ data: response, error: null });
      } else {
        // Default mock data if nothing is set, consistent with BillerApiPayload structure
        resolve({
          data: {
            legalName: "BX-IOM-01 AG",
            enterpriseIdentificationNumber: "CHE763574851",
            billRecipientSubscriptionStatus: "ALLOWED",
            sectorIds: ["string"],
            localizedData: {
              defaultLanguage: "eng",
              ger: {
                displayName: "BX-IOM-01 AG (DE)",
                emailAddress: "de@example.com",
                phone: { countryCode: 41, nationalNumber: 123456789 },
                website: "de.example.com",
                address: {
                  streetName: "Strasse DE",
                  buildingNumber: "1",
                  postalCode: "1234",
                  city: "Stadt DE",
                  countryCode: "CH",
                },
                logo: { url: "https://example.com/logo_de.png" },
              },
              fre: {
                displayName: "BX-IOM-01 AG (FR)",
                emailAddress: "fr@example.com",
                phone: { countryCode: 41, nationalNumber: 123456789 },
                website: "fr.example.com",
                address: {
                  streetName: "Rue FR",
                  buildingNumber: "1",
                  postalCode: "1234",
                  city: "Ville FR",
                  countryCode: "CH",
                },
                logo: { url: "https://example.com/logo_fr.png" },
              },
              ita: {
                displayName: "BX-IOM-01 AG (IT)",
                emailAddress: "it@example.com",
                phone: { countryCode: 41, nationalNumber: 123456789 },
                website: "it.example.com",
                address: {
                  streetName: "Via IT",
                  buildingNumber: "1",
                  postalCode: "1234",
                  city: "Citta IT",
                  countryCode: "CH",
                },
                logo: { url: "https://example.com/logo_it.png" },
              },
              eng: {
                displayName: "BX-IOM-01 AG (EN)",
                emailAddress: "en@example.com",
                phone: { countryCode: 41, nationalNumber: 123456789 },
                website: "en.example.com",
                address: {
                  streetName: "Street EN",
                  buildingNumber: "1",
                  postalCode: "1234",
                  city: "City EN",
                  countryCode: "CH",
                },
                logo: { url: "https://example.com/logo_en.png" },
              },
            },
            accounts: [
              {
                iid: "12345",
                currencyCode: "CHF",
                accountNumber: { iban: "CH5604835012345678901" },
              },
            ],
          },
          error: null,
        });
      }
    }, 500); // Simulate network delay
  });
};

/**
 * Simulates creating a new eBill configuration.
 * @param payload The API payload to create the biller.
 * @param apiUrl The base URL for the API (ignored in mock).
 * @returns A promise resolving to an object indicating success or an error.
 */
export const createBiller = async (
  payload: any,
  apiUrl?: string,
): Promise<{ success: boolean; error: string | null }> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  console.log(
    `[API Service] Creating eBill configuration to: ${resolvedApiUrl}/entity-services/settings`,
  );

  if (resolvedApiUrl) {
    try {
      const response = await fetchApi<any>(
        `${resolvedApiUrl}/entity-services/settings`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );
      if (response.error) return { success: false, error: response.error };
      return { success: true, error: null };
    } catch (error: any) {
      console.error("Error creating biller:", error);
      return {
        success: false,
        error: error.message || "Failed to create biller",
      };
    }
  }
  return new Promise((resolve) => {
    setTimeout(() => {
      if (payload.legalName === "ErrorTest") {
        // Simulate an error for testing
        resolve({
          success: false,
          error: "Failed to create biller: simulated API error.",
        });
      } else {
        mockBillerApiPayload = { ...payload }; // Store in mock DB
        resolve({ success: true, error: null });
      }
    }, 700); // Simulate network delay
  });
};

/**
 * Simulates updating an existing eBill configuration.
 * @param payload The API payload to update the biller.
 * @param id The ID of the biller to update.
 * @param apiUrl The base URL for the API (ignored in mock).
 * @returns A promise resolving to an object indicating success or an error.
 */
export const updateBiller = async (
  payload: BillerApiPayload,
  id: string,
  apiUrl?: string,
): Promise<{ success: boolean; error: string | null }> => {
  const resolvedApiUrl = resolveApiUrl(apiUrl);
  console.log(
    `[API Service] Updating eBill configuration to: ${resolvedApiUrl}/entity-services/settings/${id}`,
  );

  if (resolvedApiUrl) {
    try {
      const response = await fetchApi<any>(
        `${resolvedApiUrl}/entity-services/settings/${id}`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        },
      );
      if (response.error) return { success: false, error: response.error };
      return { success: true, error: null };
    } catch (error: any) {
      console.error("Error updating biller:", error);
      return {
        success: false,
        error: error.message || "Failed to update biller",
      };
    }
  }
  return new Promise((resolve) => {
    setTimeout(() => {
      if (!mockBillerApiPayload) {
        resolve({ success: false, error: "No existing biller to update." });
      } else if (payload.legalName === "UpdateError") {
        // Simulate an error for testing
        resolve({
          success: false,
          error: "Failed to update biller: simulated API error.",
        });
      } else {
        mockBillerApiPayload = { ...payload }; // Update in mock DB
        resolve({ success: true, error: null });
      }
    }, 700); // Simulate network delay
  });
};

export const ebillHealthCheck = async () => {
  const response = await apiClient.get("/ebill/api/healthcheck");
  return response;
};
