import { describe, expect, it } from "vitest";
import {
  countryCodeSchema,
  emailSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from "./auth.js";

describe("esquemas de autenticación", () => {
  it("normaliza el correo a minúsculas y sin espacios", () => {
    expect(emailSchema.parse("  Ana@Example.COM ")).toBe("ana@example.com");
  });

  it("exige contraseña de al menos 8 caracteres en el registro", () => {
    const base = { name: "Ana", email: "ana@example.com" };
    expect(registerSchema.safeParse({ ...base, password: "corta" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: "suficiente" }).success).toBe(true);
  });

  it("limita la contraseña a 72 bytes UTF-8, que es lo que bcrypt usa", () => {
    const base = { name: "Ana", email: "ana@example.com" };
    // 72 caracteres ASCII = 72 bytes: se acepta. 73 = se rechaza.
    expect(registerSchema.safeParse({ ...base, password: "a".repeat(72) }).success).toBe(true);
    expect(registerSchema.safeParse({ ...base, password: "a".repeat(73) }).success).toBe(false);
    // "ñ" ocupa 2 bytes: 36 letras son 72 bytes (válido) y 37 son 74 (no válido) aunque sean menos de 128 caracteres.
    expect(registerSchema.safeParse({ ...base, password: "ñ".repeat(36) }).success).toBe(true);
    expect(registerSchema.safeParse({ ...base, password: "ñ".repeat(37) }).success).toBe(false);
  });

  it("exige un token de recuperación con longitud mínima", () => {
    expect(resetPasswordSchema.safeParse({ token: "corto", password: "suficiente" }).success).toBe(
      false,
    );
  });

  it("acepta solo códigos ISO alfa-2 en mayúsculas", () => {
    expect(countryCodeSchema.safeParse("MX").success).toBe(true);
    expect(countryCodeSchema.safeParse("mx").success).toBe(false);
    expect(countryCodeSchema.safeParse("MEX").success).toBe(false);
  });

  it("no permite campos desconocidos al actualizar el perfil (evita mass assignment)", () => {
    expect(updateProfileSchema.safeParse({ role: "admin" }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ name: "Ana" }).success).toBe(true);
  });
});
