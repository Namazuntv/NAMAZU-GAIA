import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkInChallenge, getSummary, listChallenges } from "./api";
import { progressPercent } from "./model";
import { challengeFixture, summaryFixture } from "./fixtures";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("progressPercent", () => {
  it("calcula el avance y no pasa de 100", () => {
    expect(progressPercent(1, 3)).toBe(33);
    expect(progressPercent(3, 3)).toBe(100);
    expect(progressPercent(5, 3)).toBe(100);
  });

  it("un reto sin días objetivo no avanza", () => {
    expect(progressPercent(0, 0)).toBe(0);
  });
});

describe("api de retos", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lista el catálogo y valida la respuesta", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(json({ challenges: [challengeFixture] }));
    const challenges = await listChallenges();
    expect(challenges).toEqual([challengeFixture]);
    expect(vi.mocked(fetch).mock.calls[0]?.[0]).toBe("/api/challenges");
  });

  it("consulta el resumen", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(json(summaryFixture));
    expect(await getSummary()).toEqual(summaryFixture);
  });

  it("registra el día con POST sobre el identificador del reto", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      json({
        challengeId: challengeFixture.id,
        progressDays: 2,
        completed: false,
        alreadyChecked: false,
        pointsEarned: 0,
      }),
    );
    const result = await checkInChallenge(challengeFixture.id);
    expect(result.progressDays).toBe(2);

    const [url, init] = vi.mocked(fetch).mock.calls[0] ?? [];
    expect(url).toBe(`/api/challenges/${challengeFixture.id}/checkins`);
    expect((init as RequestInit).method).toBe("POST");
  });

  it("propaga el error del servidor con su código", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      json({ error: { code: "NOT_FOUND", message: "Reto no encontrado" } }, 404),
    );
    await expect(checkInChallenge("no-existe")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
  });
});
