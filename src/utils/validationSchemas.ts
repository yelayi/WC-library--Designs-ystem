/**
 * validationSchemas.ts
 * A central place for defining form validation schemas.
 */

import { ValidationSchema, rules, VALIDATION_PATTERNS } from "./validation";

// --- SFTP Configuration ---
export const sftpValidationSchema: ValidationSchema = {
  sftp_username: [rules.required()],
  sftp_password: [],
  sftp_confirm_password: [],
  sftp_public_key: [],
};

// --- Email Inbound Configuration ---
export const emailInboundValidationSchema: ValidationSchema = {
  senderEmails: [rules.required(), rules.email()],
};

// --- Email Outbound Configuration ---
export const emailExchangeValidationSchema: ValidationSchema = {
  // exchangeHost: [rules.required()],
  // exchangePort: [rules.required(), rules.number()],
  // exchangeLoginEmail: [rules.required(), rules.email()],
  tenantId: [rules.required()],
  clientId: [rules.required()],
  clientSecret: [rules.required()],
  emailsPerDay: [
    rules.required(),
    rules.number(),
    rules.min(1, "min_emails_per_day", "Must be greater than 0"),
  ],
  senderEmail: [rules.required(), rules.email()],
  subject: [rules.required()],
  emailContent: [rules.htmlRequired()],
};

export const emailSmtpValidationSchema: ValidationSchema = {
  smtpHost: [rules.required()],
  smtpPort: [rules.required(), rules.number()],
  smtpLoginEmail: [rules.required(), rules.email()],
  password: [rules.required()],
  emailsPerDay: [
    rules.required(),
    rules.number(),
    rules.min(1, "min_emails_per_day", "Must be greater than 0"),
  ],
  senderEmail: [rules.required(), rules.email()],
  subject: [rules.required()],
  emailContent: [rules.htmlRequired()],
};

// --- EDI Configuration ---
export const ediValidationSchema: ValidationSchema = {
  contact: [rules.required()],
  gateway: [rules.required(), rules.email()],
};

// --- E-Bill Configuration ---
export const eBillBaseSchema: ValidationSchema = {
  legalName: [
    rules.required(),
    rules.maxLength(70, "max_70_chars", "Max 70 characters"),
  ],
  enterpriseId: [
    rules.pattern(
      VALIDATION_PATTERNS.ENTERPRISE_ID,
      "invalid_format",
      "Invalid format (e.g. CHE-123.456.789)",
    ),
  ],
  language: [rules.required()],
  sector: [rules.required()],
  billRecipientSubscriptionStatus: [rules.required()],
};

export const eBillAccountSchema: ValidationSchema = {
  iban: [
    rules.required(),
    rules.pattern(
      VALIDATION_PATTERNS.IBAN,
      "invalid_iban",
      "Invalid IBAN format",
    ),
  ],
  iid: [
    rules.required(),
    rules.pattern(VALIDATION_PATTERNS.IID, "invalid_iid", "Format: 5 digits"),
  ],
  currency: [
    rules.required(),
    rules.pattern(
      VALIDATION_PATTERNS.CURRENCY,
      "invalid_currency",
      "Format: CHF",
    ),
  ],
};

export const eBillBrandingSchema: ValidationSchema = {
  displayName: [rules.required()],
};

// --- Print Configuration ---
export const printValidationSchema: ValidationSchema = {
  postageService: [rules.required()],
  rrn: [rules.required()],
  addressLine1: [rules.required()],
  streetName: [rules.required()],
  streetNumber: [rules.required()],
  postalCode: [rules.required()],
  countryCode: [rules.required()],
  city: [rules.required()],
};

// --- Process Configuration ---
export const processFormatValidationSchema: ValidationSchema = {
  format: [rules.required()],
  encoding: [rules.required()],
  pdfHandling: [rules.required()],
};

// --- User Management ---
export const userValidationSchema: ValidationSchema = {
  firstName: [
    rules.required(),
    rules.pattern(/^[a-zA-Z ]+$/, "only_alphabetics", "only alphabetics"),
  ],
  lastName: [
    rules.required(),
    rules.pattern(/^[a-zA-Z ]+$/, "only_alphabetics", "only alphabetics"),
  ],
  email: [rules.required(), rules.email()],
  role: [rules.required()],
};
