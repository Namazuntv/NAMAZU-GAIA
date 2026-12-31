import { describe, expect, it } from "vitest";
import { resources } from "./index.js";

/** Cada clave debe existir en español e inglés. */
function flatKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "object" && value !== null
      ? flatKeys(value as Record<string, unknown>, path)
      : [path];
  });
}

describe("traducciones", () => {
  it("español e inglés tienen las mismas claves", () => {
    const es = flatKeys(resources.es.translation).sort();
    const en = flatKeys(resources.en.translation).sort();
    expect(en).toEqual(es);
  });
});
