import request from "supertest";
import { describe, expect, it } from "vitest";
import { createTestApp } from "../../testing/test-app.js";

const user = { name: "Ana", email: "ana@example.com", password: "contraseña-segura" };
const CSRF = { "X-Requested-With": "namazu-gaia" };

function cookieFrom(setCookie: string[] | string | undefined): string | undefined {
  const list = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];
  return list.find((c) => c.startsWith("ng_rt="));
}

function cookieValue(setCookie: string | undefined): string {
  const match = /ng_rt=([^;]+)/.exec(setCookie ?? "");
  if (!match?.[1]) throw new Error("No llegó la cookie de sesión");
  return match[1];
}

describe("POST /api/auth/register", () => {
  it("crea la cuenta, devuelve el usuario sin contraseña y fija cookie httpOnly", async () => {
    const { app } = createTestApp();
    const res = await request(app).post("/api/auth/register").send(user);

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(user.email);
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(typeof res.body.accessToken).toBe("string");

    const cookie = cookieFrom(res.headers["set-cookie"]);
    expect(cookie).toBeDefined();
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/api/auth");
  });

  it("valida la entrada y responde 400 con detalles", async () => {
    const { app } = createTestApp();
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "", email: "no", password: "corta" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });

  it("responde 409 si el correo ya existe", async () => {
    const { app } = createTestApp();
    await request(app).post("/api/auth/register").send(user);
    const res = await request(app).post("/api/auth/register").send(user);
    expect(res.status).toBe(409);
  });
});

describe("POST /api/auth/login", () => {
  it("responde 401 con credenciales incorrectas", async () => {
    const { app } = createTestApp();
    await request(app).post("/api/auth/register").send(user);
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "incorrecta-123" });
    expect(res.status).toBe(401);
  });
});

describe("refresh y logout", () => {
  it("exige la cabecera X-Requested-With (protección CSRF)", async () => {
    const { app } = createTestApp();
    const res = await request(app).post("/api/auth/refresh");
    expect(res.status).toBe(403);
  });

  it("responde 401 sin cookie de sesión", async () => {
    const { app } = createTestApp();
    const res = await request(app).post("/api/auth/refresh").set(CSRF);
    expect(res.status).toBe(401);
  });

  it("rota la cookie y rechaza la anterior", async () => {
    const { app } = createTestApp();
    const reg = await request(app).post("/api/auth/register").send(user);
    const first = cookieValue(cookieFrom(reg.headers["set-cookie"]));

    const refreshed = await request(app)
      .post("/api/auth/refresh")
      .set(CSRF)
      .set("Cookie", `ng_rt=${first}`);
    expect(refreshed.status).toBe(200);
    const second = cookieValue(cookieFrom(refreshed.headers["set-cookie"]));
    expect(second).not.toBe(first);

    const reuse = await request(app)
      .post("/api/auth/refresh")
      .set(CSRF)
      .set("Cookie", `ng_rt=${first}`);
    expect(reuse.status).toBe(401);
  });

  it("logout revoca la sesión y borra la cookie", async () => {
    const { app } = createTestApp();
    const reg = await request(app).post("/api/auth/register").send(user);
    const token = cookieValue(cookieFrom(reg.headers["set-cookie"]));

    const out = await request(app)
      .post("/api/auth/logout")
      .set(CSRF)
      .set("Cookie", `ng_rt=${token}`);
    expect(out.status).toBe(204);
    const cleared = cookieFrom(out.headers["set-cookie"]);
    expect(cleared).toContain("ng_rt=;");

    const after = await request(app)
      .post("/api/auth/refresh")
      .set(CSRF)
      .set("Cookie", `ng_rt=${token}`);
    expect(after.status).toBe(401);
  });
});

describe("recuperación de contraseña por API", () => {
  it("responde 202 siempre y permite restablecer con el enlace recibido", async () => {
    const { app, mailer } = createTestApp();
    await request(app).post("/api/auth/register").send(user);

    const forgot = await request(app).post("/api/auth/forgot-password").send({ email: user.email });
    expect(forgot.status).toBe(202);

    const unknown = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "x@example.com" });
    expect(unknown.status).toBe(202);

    const token = /token=([A-Za-z0-9_-]+)/.exec(mailer.sent[0]?.text ?? "")?.[1];
    expect(token).toBeDefined();

    const reset = await request(app)
      .post("/api/auth/reset-password")
      .send({ token, password: "nueva-contraseña-123" });
    expect(reset.status).toBe(204);

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "nueva-contraseña-123" });
    expect(login.status).toBe(200);
  });

  it("limita los intentos por IP con 429", async () => {
    const { app } = createTestApp({ rateLimitMax: 2 });
    await request(app).post("/api/auth/login").send({ email: user.email, password: "x-clave-1" });
    await request(app).post("/api/auth/login").send({ email: user.email, password: "x-clave-2" });
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "x-clave-3" });
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("RATE_LIMITED");
  });
});
