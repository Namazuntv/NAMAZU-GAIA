import type { PublicUser } from "@namazu/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "../../lib/auth-store";
import { login, logout, register, requestPasswordReset, resetPassword } from "./api";

const user: PublicUser = {
  id: "u1",
  name: "Ana",
  email: "ana@example.com",
  role: "user",
  countryCode: null,
  preferences: { locale: "es", theme: "light" },
  createdAt: "2026-01-01T00:00:00.000Z",
};

function json(status: number, body: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("API de autenticación", () => {
  beforeEach(() => {
    useAuthStore.setState({ status: "anonymous", user: null, accessToken: null });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("login guarda la sesión en el store", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(json(200, { user, accessToken: "t" }))),
    );
    await login({ email: "ana@example.com", password: "clave-segura" });
    expect(useAuthStore.getState()).toMatchObject({ status: "authenticated", accessToken: "t" });
  });

  it("register guarda la sesión en el store", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(json(201, { user, accessToken: "r" }))),
    );
    await register({ name: "Ana", email: "ana@example.com", password: "clave-segura" });
    expect(useAuthStore.getState().accessToken).toBe("r");
  });

  it("logout limpia la sesión aunque el servidor falle", async () => {
    useAuthStore.setState({ status: "authenticated", user, accessToken: "x" });
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("sin red"))),
    );
    await expect(logout()).rejects.toThrow();
    expect(useAuthStore.getState().status).toBe("anonymous");
  });

  it("recuperación de contraseña envía correo y restablecer envía token", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 202 })));
    vi.stubGlobal("fetch", fetchMock);

    await requestPasswordReset("ana@example.com");
    await resetPassword({ token: "t".repeat(40), password: "nueva-clave-123" });

    const calls = fetchMock.mock.calls as unknown as [string, RequestInit][];
    expect(calls[0]?.[0]).toContain("/auth/forgot-password");
    expect(calls[1]?.[0]).toContain("/auth/reset-password");
    const body = calls[1]?.[1].body;
    expect(typeof body === "string" ? JSON.parse(body) : null).toMatchObject({
      password: "nueva-clave-123",
    });
  });
});
