export type ValidationResult = string | null;
export type ValidationFn<T> = (value: T, allValues?: any) => ValidationResult;

/**
 * Checks if a value is present.
 * @param message - The error message to return if validation fails.
 */
export const required =
  (message = "This field is required"): ValidationFn<any> =>
  (value: any): ValidationResult => {
    if (value === null || value === undefined) return message;
    if (typeof value === "string" && value.trim() === "") return message;
    if (typeof value === "boolean" && !value) return message;
    if (Array.isArray(value) && value.length === 0) return message;
    return null;
  };

/**
 * Checks if a value is numeric.
 * @param message - The error message to return if validation fails.
 */
export const numeric =
  (message = "Must be a numeric value"): ValidationFn<string | number> =>
  (value: string | number): ValidationResult => {
    if (value === null || value === undefined || String(value).trim() === "")
      return null;
    if (!/^\d+$/.test(String(value))) {
      return message;
    }
    return null;
  };

/**
 * Checks if a value is a valid email address.
 * @param message - The error message to return if validation fails.
 */
export const email =
  (message = "Invalid email format"): ValidationFn<string> =>
  (value: string): ValidationResult => {
    if (!value) return null;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return message;
    }
    return null;
  };

/**
 * Checks if a string's length is at least a minimum value.
 * @param min - The minimum length.
 * @param message - The error message to return if validation fails.
 */
export const minLength =
  (min: number, message?: string): ValidationFn<string> =>
  (value: string): ValidationResult => {
    if (!value) return null;
    if (value.length < min) {
      return message || `Must be at least ${min} characters long.`;
    }
    return null;
  };

/**
 * Checks if a string's length is at most a maximum value.
 * @param max - The maximum length.
 * @param message - The error message to return if validation fails.
 */
export const maxLength =
  (max: number, message?: string): ValidationFn<string> =>
  (value: string): ValidationResult => {
    if (!value) return null;
    if (value.length > max) {
      return message || `Must not exceed ${max} characters.`;
    }
    return null;
  };

/**
 * Checks if a value matches a regular expression.
 * @param regex - The regular expression to test against.
 * @param message - The error message to return if validation fails.
 */
export const pattern =
  (regex: RegExp, message: string): ValidationFn<string> =>
  (value: string): ValidationResult => {
    if (!value) return null;
    if (!regex.test(value)) {
      return message;
    }
    return null;
  };

export type ValidationSchema<T> = {
  [K in keyof T]?: ValidationFn<T[K]>[];
};

/**
 * Validates a single field against a schema.
 * @param field - The name of the field to validate.
 * @param data - The full form data object.
 * @param schema - The validation schema.
 */
export function validateField<T>(
  field: keyof T,
  data: T,
  schema: ValidationSchema<T>,
): string | null {
  const rules = schema[field];
  if (!rules) return null;

  for (const rule of rules) {
    const error = rule(data[field], data);
    if (error) {
      return error;
    }
  }
  return null;
}

/**
 * Validates the entire form data against a schema.
 * @param data - The full form data object.
 * @param schema - The validation schema.
 */
export function validate<T>(
  data: T,
  schema: ValidationSchema<T>,
): { errors: Partial<Record<keyof T, string>>; isValid: boolean } {
  const errors: Partial<Record<keyof T, string>> = {};

  for (const key in schema) {
    const field = key as keyof T;
    const error = validateField(field, data, schema);
    if (error) {
      errors[field] = error;
    }
  }

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
  };
}
