import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";
import { TokenService } from "./token.service.js";

const SECRET = "unit-test-secret-with-more-than-32-chars";

describe("TokenService", () => {
  it("firma y verifica un access token", () => {
    const service = new TokenService(SECRET);
    const token = service.signAccess({ sub: "user-1", role: "user" });
    expect(service.verifyAccess(token)).toEqual({ sub: "user-1", role: "user" });
  });

  it("rechaza un token firmado con otro secreto", () => {
    const token = new TokenService("otro-secreto-distinto-de-treinta-y-dos").signAccess({
      sub: "user-1",
      role: "user",
    });
    expect(() => new TokenService(SECRET).verifyAccess(token)).toThrow();
  });

  it("rechaza un token caducado", () => {
    const service = new TokenService(SECRET, -10);
    const token = service.signAccess({ sub: "user-1", role: "user" });
    expect(() => service.verifyAccess(token)).toThrow(jwt.TokenExpiredError);
  });

  it("rechaza tokens sin rol válido", () => {
    const forged = jwt.sign({ sub: "user-1", role: "superadmin" }, SECRET, {
      algorithm: "HS256",
      issuer: "namazu-gaia",
      audience: "namazu-gaia-api",
    });
    expect(() => new TokenService(SECRET).verifyAccess(forged)).toThrow();
  });

  it("rechaza algoritmo none", () => {
    const unsigned = jwt.sign({ sub: "x", role: "admin" }, "", { algorithm: "none" });
    expect(() => new TokenService(SECRET).verifyAccess(unsigned)).toThrow();
  });
});
