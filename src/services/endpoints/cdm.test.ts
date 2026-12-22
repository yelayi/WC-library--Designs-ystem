import { describe, it, expect, vi, beforeEach } from "vitest";
import apiClient, { getEnvValue } from "../api";
import { createCompany, updateCompany, NewCompanyForm } from "./cdm";

vi.mock("../api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
  getEnvValue: vi.fn(() => "iom"),
}));

const sampleForm: NewCompanyForm = {
  customerName1: "Acme AG",
  customerName2: "AG",
  taxNumber: "CHE-123.456.789",
  streetName: "Main Street 1",
  ordinalNumber: 1,
  streetPostalCode: "8000",
  cityName: "Zurich",
  countryCode: "CH",
  emailAddress: "info@acme.ch",
  phoneNumber: "+41445556677",
};

describe("endpoints/cdm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getEnvValue as any).mockReturnValue("iom");
  });

  it("createCompany calls POST /cdm/customer with built payload", async () => {
    (apiClient.post as any).mockResolvedValue({ data: { ok: true } });

    await createCompany(sampleForm);

    expect(apiClient.post).toHaveBeenCalledWith(
      "/cdm/customer?instance=iom",
      expect.objectContaining({
        Customer: [
          expect.objectContaining({
            CustomerFullName: "Acme AG",
            CustomerName1: "Acme AG",
            CustomerName2: "AG",
            TaxNumber1: "CHE123456789",
          }),
        ],
      }),
    );
  });

  it("updateCompany calls PUT /cdm/customer with customer_id query and updated payload", async () => {
    (apiClient.put as any).mockResolvedValue({ data: { ok: true } });

    await updateCompany(sampleForm, "cust-99");

    expect(apiClient.put).toHaveBeenCalledWith(
      "/cdm/customer?customer_id=cust-99",
      expect.objectContaining({
        Customer: [
          expect.objectContaining({
            CustomerFullName: "Acme AG",
            CustomerName1: "Acme AG",
            CustomerName2: "AG",
            TaxNumber1: "CHE123456789",
            registration_number: "CHE-123.456.789",
            customer_address: [
              expect.objectContaining({
                StreetName: "Main Street 1",
                StreetPostalCode: "8000",
                CityName: "Zurich",
                CountryCode: "CH",
              }),
            ],
            customer_mail: [
              expect.objectContaining({
                EmailAddress: "info@acme.ch",
                OrdinalNumber: 1,
              }),
            ],
            customer_phone: [
              expect.objectContaining({
                PhoneNumber: "+41445556677",
                OrdinalNumber: 1,
              }),
            ],
          }),
        ],
      }),
    );
  });
});
