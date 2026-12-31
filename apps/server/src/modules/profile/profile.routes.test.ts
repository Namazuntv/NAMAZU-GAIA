import request from "supertest";
import { describe, expect, it } from "vitest";
import { createTestApp } from "../../testing/test-app.js";

const user = { name: "Ana", email: "ana@example.com", password: "contraseña-segura" };

async function registerAndGetToken(app: ReturnType<typeof createTestApp>["app"]) {
  const res = await request(app).post("/api/auth/register").send(user);
  return { token: res.body.accessToken as string, userId: (res.body.user as { id: string }).id };
}

describe("perfil", () => {
  it("exige sesión", async () => {
    const { app } = createTestApp();
    const res = await request(app).get("/api/profile");
    expect(res.status).toBe(401);
  });

  it("devuelve el perfil del usuario autenticado", async () => {
    const { app } = createTestApp();
    const { token } = await registerAndGetToken(app);
    const res = await request(app).get("/api/profile").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.email).toBe(user.email);
    expect(res.body.passwordHash).toBeUndefined();
  });

  it("actualiza nombre, país y preferencias", async () => {
    const { app } = createTestApp();
    const { token } = await registerAndGetToken(app);
    const res = await request(app)
      .patch("/api/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Ana M.", countryCode: "MX", preferences: { locale: "en", theme: "dark" } });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      name: "Ana M.",
      countryCode: "MX",
      preferences: { locale: "en", theme: "dark" },
    });
  });

  it("rechaza un código de país inválido y campos desconocidos", async () => {
    const { app } = createTestApp();
    const { token } = await registerAndGetToken(app);
    const badCountry = await request(app)
      .patch("/api/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ countryCode: "mexico" });
    expect(badCountry.status).toBe(400);

    const extraField = await request(app)
      .patch("/api/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ role: "admin" });
    expect(extraField.status).toBe(400);
  });

  it("exporta los datos de la cuenta como archivo adjunto", async () => {
    const { app } = createTestApp();
    const { token } = await registerAndGetToken(app);
    const res = await request(app)
      .get("/api/profile/export")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.headers["content-disposition"]).toContain("attachment");
    expect(res.body.account.email).toBe(user.email);
    expect(res.body.account.passwordHash).toBeUndefined();
  });

  it("borra la cuenta solo con la contraseña correcta", async () => {
    const { app } = createTestApp();
    const { token } = await registerAndGetToken(app);

    const wrong = await request(app)
      .delete("/api/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ password: "no-es-la-clave" });
    expect(wrong.status).toBe(401);

    const ok = await request(app)
      .delete("/api/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ password: user.password });
    expect(ok.status).toBe(204);

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: user.password });
    expect(login.status).toBe(401);
  });
});
