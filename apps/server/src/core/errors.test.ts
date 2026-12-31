import { describe, expect, it } from "vitest";
import {
  badRequest,
  notFound,
  unauthorized,
  forbidden,
  conflict,
  tooManyRequests,
} from "./errors.js";

describe("errores de aplicación", () => {
  it.each([
    [notFound(), 404, "NOT_FOUND"],
    [badRequest("x"), 400, "BAD_REQUEST"],
    [unauthorized(), 401, "UNAUTHORIZED"],
    [forbidden(), 403, "FORBIDDEN"],
    [conflict("x"), 409, "CONFLICT"],
    [tooManyRequests(), 429, "RATE_LIMITED"],
  ])("tiene código HTTP y código estable", (err, status, code) => {
    expect(err.statusCode).toBe(status);
    expect(err.code).toBe(code);
  });
});
