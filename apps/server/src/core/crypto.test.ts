import { describe, expect, it } from "vitest";
import { randomToken, sha256 } from "./crypto.js";

describe("crypto", () => {
  it("genera tokens únicos y codificados en base64url", () => {
    const a = randomToken();
    const b = randomToken();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(a.length).toBeGreaterThanOrEqual(42);
  });

  it("sha256 es determinista y no devuelve el valor original", () => {
    expect(sha256("secreto")).toBe(sha256("secreto"));
    expect(sha256("secreto")).not.toContain("secreto");
    expect(sha256("secreto")).toHaveLength(64);
  });
});
