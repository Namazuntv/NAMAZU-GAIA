import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiRequest, refreshSession } from "./api";
import { useAuthStore } from "./auth-store";

const user = {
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

describe("cliente API", () => {
  beforeEach(() => {
    useAuthStore.setState({ status: "loading", user: null, accessToken: null });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renueva la sesión una sola vez aunque haya llamadas concurrentes", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json(200, { user, accessToken: "tok-1" })));
    vi.stubGlobal("fetch", fetchMock);

    const [a, b] = await Promise.all([refreshSession(), refreshSession()]);

    expect(a).toBe(true);
    expect(b).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe("authenticated");
  });

  it("ante un 401 renueva la sesión y reintenta la petición", async () => {
    useAuthStore.setState({ accessToken: "caducado" });
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url =
          typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        calls.push(url);
        if (url.endsWith("/auth/refresh")) {
          return Promise.resolve(json(200, { user, accessToken: "nuevo" }));
        }
        const auth = (init?.headers as Record<string, string>).Authorization;
        return Promise.resolve(
          auth === "Bearer nuevo"
            ? json(200, user)
            : json(401, { error: { code: "UNAUTHORIZED", message: "x" } }),
        );
      }),
    );

    const result = await apiRequest("/profile", null, { method: "GET" }).catch(() => "error");
    expect(result).toBeUndefined();
    expect(calls.filter((c) => c.endsWith("/auth/refresh"))).toHaveLength(1);
  });

  it("convierte errores del servidor en ApiError con código estable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(json(409, { error: { code: "CONFLICT", message: "Ya existe" } })),
      ),
    );
    const err = await apiRequest("/auth/register", null, { method: "POST", auth: false }).catch(
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe("CONFLICT");
    expect((err as ApiError).status).toBe(409);
  });
});
