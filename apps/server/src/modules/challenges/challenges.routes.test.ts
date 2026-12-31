import request from "supertest";
import { describe, expect, it } from "vitest";
import { createTestApp } from "../../testing/test-app.js";
import { seedChallenges } from "./challenge.seed.js";

async function setup() {
  const testApp = createTestApp();
  await seedChallenges(testApp.repos.challenges);
  const token = testApp.container.tokens.signAccess({ sub: "user-1", role: "user" });
  const [first] = await testApp.container.challenges.list();
  return { ...testApp, token, challengeId: first!.id };
}

describe("GET /api/challenges", () => {
  it("lista el catálogo público sin sesión, sin progreso ni clave interna", async () => {
    const { app } = await setup();
    const res = await request(app).get("/api/challenges");
    expect(res.status).toBe(200);
    expect(res.body.challenges).toHaveLength(6);
    expect(res.body.challenges[0]).toMatchObject({ progressDays: 0, checkedInToday: false });
    expect(res.body.challenges[0].key).toBeUndefined();
  });

  it("con sesión muestra el progreso de la persona", async () => {
    const { app, token, challengeId } = await setup();
    await request(app)
      .post(`/api/challenges/${challengeId}/checkins`)
      .set("Authorization", `Bearer ${token}`);

    const res = await request(app).get("/api/challenges").set("Authorization", `Bearer ${token}`);
    const entry = res.body.challenges.find((c: { id: string }) => c.id === challengeId);
    expect(entry).toMatchObject({ progressDays: 1, checkedInToday: true });
  });

  it("un token caducado o inválido no bloquea el catálogo: se trata como anónimo", async () => {
    const { app } = await setup();
    const res = await request(app)
      .get("/api/challenges")
      .set("Authorization", "Bearer no-es-un-token");
    expect(res.status).toBe(200);
  });
});

describe("POST /api/challenges/:id/checkins", () => {
  it("exige sesión", async () => {
    const { app, challengeId } = await setup();
    const res = await request(app).post(`/api/challenges/${challengeId}/checkins`);
    expect(res.status).toBe(401);
  });

  it("registra el día y devuelve el progreso; repetirlo no cuenta dos veces", async () => {
    const { app, token, challengeId } = await setup();
    const first = await request(app)
      .post(`/api/challenges/${challengeId}/checkins`)
      .set("Authorization", `Bearer ${token}`);
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({
      challengeId,
      progressDays: 1,
      alreadyChecked: false,
      pointsEarned: 0,
    });

    const again = await request(app)
      .post(`/api/challenges/${challengeId}/checkins`)
      .set("Authorization", `Bearer ${token}`);
    expect(again.body).toMatchObject({ progressDays: 1, alreadyChecked: true });
  });

  it("responde 404 si el reto no existe", async () => {
    const { app, token } = await setup();
    const res = await request(app)
      .post("/api/challenges/no-existe/checkins")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });
});

describe("GET /api/challenges/summary", () => {
  it("exige sesión y devuelve el resumen de la persona", async () => {
    const { app, token, challengeId } = await setup();
    expect((await request(app).get("/api/challenges/summary")).status).toBe(401);

    await request(app)
      .post(`/api/challenges/${challengeId}/checkins`)
      .set("Authorization", `Bearer ${token}`);
    const res = await request(app)
      .get("/api/challenges/summary")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      points: 0,
      currentStreak: 1,
      longestStreak: 1,
      completedCount: 0,
    });
  });
});
