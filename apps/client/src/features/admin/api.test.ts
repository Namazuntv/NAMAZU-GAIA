import type { ChallengeAdminInput } from "@namazu/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "../../lib/auth-store";
import { deletePlace, saveAdminChallenge } from "./api";

const input: ChallengeAdminInput = {
  key: "reto-prueba",
  title: { es: "Reto de prueba", en: "Test challenge" },
  description: { es: "Descripción.", en: "Description." },
  category: "waste",
  targetDays: 3,
  points: 10,
  active: true,
};

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

describe("features/admin/api", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    useAuthStore.setState({ status: "anonymous", user: null, accessToken: null });
  });

  it("sin id crea el reto con POST y con id lo edita con PUT en su ruta", async () => {
    useAuthStore.setState({ status: "authenticated", user: null, accessToken: "token" });
    const fetchMock = vi.fn((_input: string, _init?: RequestInit) =>
      Promise.resolve(json({ ...input, id: "c1" })),
    );
    vi.stubGlobal("fetch", fetchMock);

    await saveAdminChallenge(null, input);
    await saveAdminChallenge("c1", input);

    const [createUrl, createInit] = fetchMock.mock.calls[0] ?? [];
    const [editUrl, editInit] = fetchMock.mock.calls[1] ?? [];
    expect(createUrl).toBe("/api/admin/challenges");
    expect(createInit?.method).toBe("POST");
    expect(editUrl).toBe("/api/admin/challenges/c1");
    expect(editInit?.method).toBe("PUT");
  });

  it("borrar un lugar usa DELETE sobre su ruta y no espera cuerpo", async () => {
    useAuthStore.setState({ status: "authenticated", user: null, accessToken: "token" });
    const fetchMock = vi.fn((_input: string, _init?: RequestInit) =>
      Promise.resolve(new Response(null, { status: 204 })),
    );
    vi.stubGlobal("fetch", fetchMock);

    await deletePlace("p 1");

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/admin/places/p%201");
    expect(init?.method).toBe("DELETE");
  });
});
