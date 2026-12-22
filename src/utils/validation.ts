/**
 * validation.ts
 * A common utility for handling form validations across components.
 */

// Basic regex patterns
export const VALIDATION_PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  NUMBER: /^\d+$/,
  ALPHANUMERIC: /^[a-zA-Z0-9]+$/,
  URL: /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]+)*\/?$/,
  // Example specialized formats
  IBAN: /^(CH|LI)\d{7}[0-9A-Z]{12}$/,
  IID: /^\d{5}$/,
  CURRENCY: /^[A-Z]{3}$/,
  ENTERPRISE_ID: /^(CHE([\d.-]{12}|\d{9}))$/,
};

/**
 * Common validation check functions
 * These return true if VALID, false if INVALID.
 */
export const checks = {
  isRequired: (value: any): boolean => {
    if (value === undefined || value === null) return false;
    if (typeof value === "string") return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0;
    return true;
  },

  isHtmlRequired: (value: any): boolean => {
    if (value === undefined || value === null) return false;
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed.length === 0) return false;
      if (/<(img|svg|iframe|video|audio|input|hr)[^>]*>/i.test(trimmed))
        return true;
      const text = trimmed
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/gi, " ")
        .trim();
      return text.length > 0;
    }
    if (Array.isArray(value)) return value.length > 0;
    return true;
  },

  isEmail: (value: string): boolean => {
    if (!value) return true; // Optional by default. Use isRequired alongside it.
    return VALIDATION_PATTERNS.EMAIL.test(value);
  },

  isNumber: (value: string | number): boolean => {
    if (!value && value !== 0) return true;
    return (
      !Number.isNaN(Number(value)) &&
      VALIDATION_PATTERNS.NUMBER.test(String(value))
    );
  },

  min: (value: string | number, min: number): boolean => {
    if (!value && value !== 0) return true;
    const num = Number(value);
    if (Number.isNaN(num)) return false;
    return num >= min;
  },

  maxLength: (value: string, max: number): boolean => {
    if (!value) return true;
    return value.length <= max;
  },

  minLength: (value: string, min: number): boolean => {
    if (!value) return true;
    return value.length >= min;
  },

  minDigits: (value: string, min: number): boolean => {
    if (!value) return true;
    return String(value).replace(/\D/g, "").length >= min;
  },

  matchesPattern: (value: string, pattern: RegExp): boolean => {
    if (!value) return true;
    return pattern.test(value);
  },
};

/**
 * A Rule object structure to group validation logic and its corresponding error message.
 */
export type ValidationRule = {
  validate: (value: any) => boolean;
  messageKey: string;
  defaultMessage: string;
  variables?: Record<string, any>;
};

export type ValidationSchema<TField extends string = string> = Partial<
  Record<TField, ValidationRule[]>
>;
export type ValidationErrors<TField extends string = string> = Partial<
  Record<TField, string>
>;

/**
 * Rule creators that return a ValidationRule ready to be used by the validator.
 */
export const rules = {
  required: (): ValidationRule => ({
    validate: checks.isRequired,
    messageKey: "required_field",
    defaultMessage: "This field is required",
  }),

  email: (): ValidationRule => ({
    validate: checks.isEmail,
    messageKey: "invalid_email_format",
    defaultMessage: "Invalid email format",
  }),

  number: (): ValidationRule => ({
    validate: checks.isNumber,
    messageKey: "invalid_number",
    defaultMessage: "Must be a valid number",
  }),

  numeric: (): ValidationRule => ({
    // ← add this
    validate: checks.isNumber,
    messageKey: "invalid_number",
    defaultMessage: "Must be a valid number",
  }),

  min: (
    minVal: number,
    messageKey = "min_value_error",
    defaultMessage = `Minimum value is ${minVal}`,
  ): ValidationRule => ({
    validate: (val: any) => checks.min(val, minVal),
    messageKey,
    defaultMessage,
  }),

  maxLength: (
    max: number,
    messageKey = "max_length_exceeded",
    defaultMessage = `Maximum length is ${max} characters`,
  ): ValidationRule => ({
    validate: (val: string) => checks.maxLength(val, max),
    messageKey,
    defaultMessage,
    variables: { max },
  }),

  minLength: (
    min: number,
    messageKey = "min_length_error",
    defaultMessage = `Minimum length is ${min} characters`,
  ): ValidationRule => ({
    validate: (val: string) => checks.minLength(val, min),
    messageKey,
    defaultMessage,
    variables: { min },
  }),

  minDigits: (
    min: number,
    messageKey = "min_digits_error",
    defaultMessage = `Minimum ${min} digits required`,
  ): ValidationRule => ({
    validate: (val: string) => checks.minDigits(val, min),
    messageKey,
    defaultMessage,
    variables: { min },
  }),

  pattern: (
    regex: RegExp,
    messageKey: string,
    defaultMessage = "Invalid format",
  ): ValidationRule => ({
    // ← default message
    validate: (val: string) => checks.matchesPattern(val, regex),
    messageKey,
    defaultMessage,
  }),

  htmlRequired: (
    messageKey = "required_field",
    defaultMessage = "This field is required",
  ): ValidationRule => ({
    validate: checks.isHtmlRequired,
    messageKey,
    defaultMessage,
  }),
};

/**
 * Evaluates a given value against an array of ValidationRules.
 * Returns the localized error message of the first failing rule, or null if all pass.
 *
 * @param value The field value to validate
 * @param fieldRules An array of ValidationRule to check against
 * @param t Optional translation function
 */
export const validateField = (
  value: any,
  fieldRules: ValidationRule[],
  t?: (key: string, variables?: Record<string, any>) => string,
): string | null => {
  for (const rule of fieldRules) {
    if (!rule.validate(value)) {
      return t
        ? t(rule.messageKey, rule.variables) || rule.defaultMessage
        : rule.defaultMessage;
    }
  }
  return null;
};

/**
 * Validates a single field from a schema against a value bag.
 */
export const validateSchemaField = <
  TValues extends Record<string, any>,
  TField extends Extract<keyof TValues, string>,
>(
  values: TValues,
  field: TField,
  schema: ValidationSchema<TField>,
  t?: (key: string) => string,
): string | null => {
  const fieldRules = schema[field];
  if (!fieldRules || fieldRules.length === 0) return null;
  return validateField(values[field], fieldRules, t);
};

/**
 * Validates all schema fields against a value bag.
 */
export const validateSchema = <
  TValues extends Record<string, any>,
  TField extends Extract<keyof TValues, string>,
>(
  values: TValues,
  schema: ValidationSchema<TField>,
  t?: (key: string) => string,
): ValidationErrors<TField> => {
  const errors: ValidationErrors<TField> = {};

  (Object.keys(schema) as TField[]).forEach((field) => {
    const fieldRules = schema[field];
    if (!fieldRules || fieldRules.length === 0) return;

    const error = validateField(values[field], fieldRules, t);
    if (error) {
      errors[field] = error;
    }
  });

  return errors;
};
