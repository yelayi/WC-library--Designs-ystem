import apiClient, { getEnvValue } from "../api";

export interface NewCompanyForm {
  customerName1: string;
  customerName2: string;
  taxNumber: string;
  streetName: string;
  ordinalNumber: number;
  streetPostalCode: string;
  cityName: string;
  countryCode: string;
  emailAddress: string;
  phoneNumber: string;
}

export const fetchCompanies = async ({
  limit,
  offset,
  search,
  customer_name,
}: {
  limit?: number;
  offset?: number;
  search?: string;
  customer_name?: string;
} = {}) => {
  const params: Record<string, any> = {};
  if (limit !== undefined) params.limit = limit;
  if (offset !== undefined) params.offset = offset;
  if (search) params.search = search;
  if (customer_name) params.customer_name = customer_name;
  return await apiClient.get(`/cdm/customers`, { params });
};

export const buildCompanyPayload = (
  formData: NewCompanyForm,
) => ({
  Customer: [
    {

      CustomerFullName: formData.customerName1.trim(),
      CustomerName1: formData.customerName1.trim(),
      CustomerName2: formData.customerName2.trim(),
      TaxNumber1: formData.taxNumber.replace(/[-.]/g, ""),
      registration_number: formData.taxNumber.trim(),
      customer_address: [
        {
          StreetName: formData.streetName,
          StreetPostalCode: formData.streetPostalCode,
          CityName: formData.cityName,
          CountryCode: formData.countryCode,
          is_primary: true,
          address_type: "CUSTOMER",
        },
      ],
      customer_mail: [
        {
          EmailAddress: formData.emailAddress,
          OrdinalNumber: formData.ordinalNumber,
        },
      ],
      customer_phone: [
        {
          PhoneNumber: formData.phoneNumber,
          OrdinalNumber: formData.ordinalNumber,
        },
      ],
    },
  ],
});

export const createCompany = async (formData: NewCompanyForm) => {
  try {
    const tenantName = getEnvValue("VITE_THEME_TENANT_NAME", "");
    return await apiClient.post(
      `/cdm/customer?instance=${tenantName}`,
      buildCompanyPayload(formData),
    );
  } catch (error) {
    console.error("Failed to create company:", error);
    throw error;
  }
};

export const updateCompany = async (
  formData: NewCompanyForm,
  customerId?: string,
) => {
  try {
    return await apiClient.put(
      `/cdm/customer?customer_id=${customerId}`,
      buildCompanyPayload(formData),
    );
  } catch (error) {
    console.error("Failed to update company:", error);
    throw error;
  }
};

export const deleteUser = async (identityId: string) => {
  return await apiClient.delete(`/cdm/entity-user-identity/${identityId}`);
};
