import { describe, expect, it } from "vitest";
import { AppError } from "../../core/errors.js";
import { CapturingMailer, createInMemoryRepos } from "../../testing/in-memory.js";
import { AuthService, REFRESH_TTL_MS, RESET_TTL_MS } from "./auth.service.js";
import { TokenService } from "./token.service.js";

const CLIENT = "http://localhost:5173";
const SECRET = "auth-service-test-secret-with-more-than-32";

/** Reloj controlable: las pruebas adelantan el tiempo para simular caducidades. */
function createClock(start = new Date("2026-01-01T00:00:00Z")) {
  let current = start.getTime();
  return {
    now: () => new Date(current),
    advance: (ms: number) => {
      current += ms;
    },
  };
}

function setup(clock = createClock()) {
  const { repos, stores } = createInMemoryRepos();
  const mailer = new CapturingMailer();
  const tokens = new TokenService(SECRET);
  const auth = new AuthService({
    ...repos,
    tokens,
    mailer,
    clientOrigin: CLIENT,
    now: clock.now,
  });
  return { auth, mailer, tokens, stores, clock };
}

const newUser = {
  name: "Ana",
  email: "ana@example.com",
  password: "contraseña-segura",
};

async function expectAppError(promise: Promise<unknown>, status: number): Promise<void> {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(AppError);
  expect((err as AppError).statusCode).toBe(status);
}

function tokenFromMail(mailer: CapturingMailer): string {
  const text = mailer.sent[0]?.text ?? "";
  const match = /token=([A-Za-z0-9_-]+)/.exec(text);
  if (!match?.[1]) throw new Error("El correo no contiene token");
  return match[1];
}

describe("AuthService.register", () => {
  it("crea la cuenta con preferencias por defecto y devuelve sesión", async () => {
    const { auth, tokens } = setup();
    const session = await auth.register(newUser);
    expect(session.user.email).toBe(newUser.email);
    expect(session.user.preferences).toEqual({ locale: "es", theme: "light" });
    expect(session.user.countryCode).toBeNull();
    expect(tokens.verifyAccess(session.accessToken).sub).toBe(session.user.id);
    expect(session.refreshToken.length).toBeGreaterThan(40);
  });

  it("no guarda la contraseña en claro", async () => {
    const { auth, stores } = setup();
    await auth.register(newUser);
    const [stored] = [...stores.users.values()];
    expect(stored?.passwordHash).not.toContain(newUser.password);
    expect(stored?.passwordHash.startsWith("$2")).toBe(true);
  });

  it("rechaza un correo ya registrado con 409", async () => {
    const { auth } = setup();
    await auth.register(newUser);
    await expectAppError(auth.register(newUser), 409);
  });
});

describe("AuthService.login", () => {
  it("acepta credenciales correctas", async () => {
    const { auth } = setup();
    await auth.register(newUser);
    const session = await auth.login(newUser.email, newUser.password);
    expect(session.user.email).toBe(newUser.email);
  });

  it("responde 401 igual para contraseña incorrecta y correo inexistente", async () => {
    const { auth } = setup();
    await auth.register(newUser);
    await expectAppError(auth.login(newUser.email, "otra-contraseña"), 401);
    await expectAppError(auth.login("nadie@example.com", "otra-contraseña"), 401);
  });
});

describe("AuthService.refresh (rotación)", () => {
  it("rota el refresh token: el nuevo funciona y el anterior queda inválido", async () => {
    const { auth } = setup();
    const first = await auth.register(newUser);
    const second = await auth.refresh(first.refreshToken);
    expect(second.refreshToken).not.toBe(first.refreshToken);
    await expect(auth.refresh(second.refreshToken)).resolves.toBeDefined();
  });

  it("reutilizar un token rotado revoca toda la familia", async () => {
    const { auth } = setup();
    const first = await auth.register(newUser);
    const second = await auth.refresh(first.refreshToken);

    // Un atacante reutiliza el token viejo: se revoca la familia completa.
    await expectAppError(auth.refresh(first.refreshToken), 401);
    // Incluso el token legítimo más reciente queda revocado.
    await expectAppError(auth.refresh(second.refreshToken), 401);
  });

  it("rechaza una sesión caducada", async () => {
    const clock = createClock();
    const { auth } = setup(clock);
    const session = await auth.register(newUser);

    clock.advance(REFRESH_TTL_MS + 1000);
    await expectAppError(auth.refresh(session.refreshToken), 401);
  });

  it("rechaza un token desconocido", async () => {
    const { auth } = setup();
    await expectAppError(auth.refresh("token-inventado"), 401);
  });
});

describe("AuthService.logout", () => {
  it("revoca la sesión para que el refresh posterior falle", async () => {
    const { auth } = setup();
    const session = await auth.register(newUser);
    await auth.logout(session.refreshToken);
    await expectAppError(auth.refresh(session.refreshToken), 401);
  });
});

describe("AuthService recuperación de contraseña", () => {
  it("envía el enlace a la cuenta existente", async () => {
    const { auth, mailer } = setup();
    await auth.register(newUser);
    await auth.requestPasswordReset(newUser.email);
    expect(mailer.sent).toHaveLength(1);
    expect(mailer.sent[0]?.to).toBe(newUser.email);
    expect(mailer.sent[0]?.text).toContain(`${CLIENT}/restablecer?token=`);
  });

  it("no envía nada ni revela si el correo no existe", async () => {
    const { auth, mailer } = setup();
    await expect(auth.requestPasswordReset("nadie@example.com")).resolves.toBeUndefined();
    expect(mailer.sent).toHaveLength(0);
  });

  it("restablece la contraseña y revoca las sesiones activas", async () => {
    const { auth, mailer } = setup();
    const session = await auth.register(newUser);
    await auth.requestPasswordReset(newUser.email);
    await auth.resetPassword(tokenFromMail(mailer), "nueva-contraseña-123");

    await expect(auth.login(newUser.email, "nueva-contraseña-123")).resolves.toBeDefined();
    await expectAppError(auth.login(newUser.email, newUser.password), 401);
    await expectAppError(auth.refresh(session.refreshToken), 401);
  });

  it("el enlace solo se puede usar una vez", async () => {
    const { auth, mailer } = setup();
    await auth.register(newUser);
    await auth.requestPasswordReset(newUser.email);
    const token = tokenFromMail(mailer);
    await auth.resetPassword(token, "primera-nueva-clave");
    await expectAppError(auth.resetPassword(token, "segunda-nueva-clave"), 400);
  });

  it("rechaza un enlace caducado", async () => {
    const clock = createClock();
    const { auth, mailer } = setup(clock);
    await auth.register(newUser);
    await auth.requestPasswordReset(newUser.email);
    const token = tokenFromMail(mailer);

    clock.advance(RESET_TTL_MS + 1000);
    await expectAppError(auth.resetPassword(token, "clave-muy-nueva"), 400);
  });

  it("un fallo del proveedor de correo no rompe la respuesta", async () => {
    const { repos } = createInMemoryRepos();
    const failingMailer = {
      send: () => Promise.reject(new Error("proveedor caído")),
    };
    const auth = new AuthService({
      ...repos,
      tokens: new TokenService(SECRET),
      mailer: failingMailer,
      clientOrigin: CLIENT,
    });
    await auth.register(newUser);
    await expect(auth.requestPasswordReset(newUser.email)).resolves.toBeUndefined();
  });
});
