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
