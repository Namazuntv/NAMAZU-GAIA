import type { PublicUser } from "@namazu/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "../../lib/auth-store";
import { deleteAccount, downloadAccountData, getProfile, updateProfile } from "./api";

const user: PublicUser = {
  id: "u1",
  name: "Ana",
  email: "ana@example.com",
  role: "user",
  countryCode: "MX",
  preferences: { locale: "es", theme: "dark" },
  createdAt: "2026-01-01T00:00:00.000Z",
};

function json(status: number, body: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("API de perfil", () => {
  beforeEach(() => {
    useAuthStore.setState({ status: "authenticated", user, accessToken: "tok" });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("obtiene el perfil con el access token", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json(200, user)));
    vi.stubGlobal("fetch", fetchMock);
    await expect(getProfile()).resolves.toMatchObject({ countryCode: "MX" });
    const headers = (fetchMock.mock.calls as unknown as [string, RequestInit][])[0]?.[1]
      .headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer tok");
  });

  it("actualiza el perfil con PATCH", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json(200, { ...user, name: "Ana M." })));
    vi.stubGlobal("fetch", fetchMock);
    const updated = await updateProfile({ name: "Ana M." });
    expect(updated.name).toBe("Ana M.");
    const init = (fetchMock.mock.calls as unknown as [string, RequestInit][])[0]?.[1];
    expect(init?.method).toBe("PATCH");
  });

  it("borrar la cuenta limpia la sesión", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 204 }))),
    );
    await deleteAccount("clave-segura");
    expect(useAuthStore.getState().status).toBe("anonymous");
  });

  it("descarga los datos como archivo JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(json(200, { account: {} }))),
    );
    const createObjectURL = vi.fn(() => "blob:fake");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL }));
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);

    await downloadAccountData();

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:fake");
  });

  it("falla si la exportación responde con error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(json(500, { error: { code: "INTERNAL", message: "x" } }))),
    );
    await expect(downloadAccountData()).rejects.toThrow(/Exportación fallida/);
  });
});
