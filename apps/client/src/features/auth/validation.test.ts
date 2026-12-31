import { describe, expect, it } from "vitest";
import {
  validateCountry,
  validateEmail,
  validateName,
  validatePassword,
  validateRequired,
} from "./validation";

describe("validaciones de formulario", () => {
  it("nombre: vacío, demasiado largo y válido", () => {
    expect(validateName("   ")).toBe("validation.nameRequired");
    expect(validateName("a".repeat(81))).toBe("validation.nameTooLong");
    expect(validateName("Ana")).toBeUndefined();
  });

  it("correo: obligatorio y con formato", () => {
    expect(validateEmail("")).toBe("validation.required");
    expect(validateEmail("sin-arroba")).toBe("validation.emailInvalid");
    expect(validateEmail("ana@example.com")).toBeUndefined();
  });

  it("contraseña: mínimo de 8 caracteres", () => {
    expect(validatePassword("corta")).toBe("validation.passwordShort");
    expect(validatePassword("suficiente-1")).toBeUndefined();
  });

  it("obligatorio y país opcional con código ISO", () => {
    expect(validateRequired("  ")).toBe("validation.required");
    expect(validateCountry("")).toBeUndefined();
    expect(validateCountry("MX")).toBeUndefined();
    expect(validateCountry("mexico")).toBe("validation.countryInvalid");
  });
});
