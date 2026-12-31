import { countryCodeSchema, emailSchema, nameSchema, passwordSchema } from "@namazu/shared";

/** Devuelve claves i18n de error por campo. Un objeto vacío significa formulario válido. */
export type FieldErrors = Partial<Record<string, string>>;

export function validateName(value: string): string | undefined {
  const result = nameSchema.safeParse(value);
  if (result.success) return undefined;
  return result.error.issues[0]?.code === "too_small"
    ? "validation.nameRequired"
    : "validation.nameTooLong";
}

export function validateEmail(value: string): string | undefined {
  if (value.trim() === "") return "validation.required";
  return emailSchema.safeParse(value).success ? undefined : "validation.emailInvalid";
}

export function validatePassword(value: string): string | undefined {
  const result = passwordSchema.safeParse(value);
  if (result.success) return undefined;
  return result.error.issues[0]?.code === "too_small"
    ? "validation.passwordShort"
    : "validation.passwordLong";
}

export function validateRequired(value: string): string | undefined {
  return value.trim() === "" ? "validation.required" : undefined;
}

/** Código de país opcional: vacío significa "sin país". */
export function validateCountry(value: string): string | undefined {
  if (value.trim() === "") return undefined;
  return countryCodeSchema.safeParse(value).success ? undefined : "validation.countryInvalid";
}
