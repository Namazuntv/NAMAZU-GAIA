import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CarbonInput } from "@namazu/shared";
import { ApiError } from "../../lib/api";
import { useAuthStore } from "../../lib/auth-store";
import { calculate, deleteEntry, getCatalog, listEntries, saveEntry } from "./api";
import { catalogFixture, entryFixture, resultFixture } from "./fixtures";

function json(status: number, body: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function lastCall(fetchMock: ReturnType<typeof vi.fn>): [string, RequestInit] {
  return (fetchMock.mock.calls as unknown as [string, RequestInit][]).at(-1) as [
    string,
    RequestInit,
  ];
}

describe("API de carbono", () => {
  beforeEach(() => {
    useAuthStore.setState({ status: "authenticated", user: null, accessToken: "tok" });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("el catálogo es público: no envía el access token", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json(200, catalogFixture)));
    vi.stubGlobal("fetch", fetchMock);
    const catalog = await getCatalog();
    expect(catalog.countries).toHaveLength(2);
    const [url, init] = lastCall(fetchMock);
    expect(url).toBe("/api/carbon/catalog");
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("el cálculo envía las cantidades por POST con el token", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json(200, resultFixture())));
    vi.stubGlobal("fetch", fetchMock);
    const input: CarbonInput = { carPetrolKm: 100 };
    const result = await calculate(input);
    expect(result.totalKgCo2e).toBe(16.5);
    const [url, init] = lastCall(fetchMock);
    expect(url).toBe("/api/carbon/calculate");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({ carPetrolKm: 100 });
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
  });

  it("guardar devuelve la entrada creada", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json(201, entryFixture({ id: "nueva" }))));
    vi.stubGlobal("fetch", fetchMock);
    const saved = await saveEntry({ period: "2026-05", carPetrolKm: 10 });
    expect(saved.id).toBe("nueva");
    expect(lastCall(fetchMock)[1].method).toBe("POST");
  });

  it("listar devuelve solo el arreglo de entradas", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(json(200, { entries: [entryFixture()] }))),
    );
    await expect(listEntries()).resolves.toHaveLength(1);
  });

  it("borrar codifica el identificador y no espera cuerpo", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    vi.stubGlobal("fetch", fetchMock);
    await expect(deleteEntry("a/b")).resolves.toBeUndefined();
    const [url, init] = lastCall(fetchMock);
    expect(url).toBe("/api/carbon/entries/a%2Fb");
    expect(init.method).toBe("DELETE");
  });

  it("un error del servidor llega como ApiError con su código", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(json(404, { error: { code: "NOT_FOUND", message: "No encontrado" } })),
      ),
    );
    const error = await deleteEntry("x").catch((err: unknown) => err);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe("NOT_FOUND");
  });
});
