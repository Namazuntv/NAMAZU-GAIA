import { afterEach, describe, expect, it, vi } from "vitest";
import { buildLibraryQuery, listLibrary } from "./api";
import { areaFixture, speciesFixture } from "./fixtures";
import { commonNamesFor, displayName } from "./model";

describe("nombres de la ficha", () => {
  it("una especie se muestra por su nombre científico y lista hasta tres nombres comunes", () => {
    expect(displayName(speciesFixture, "es")).toBe("Lynx rufus");
    expect(commonNamesFor(speciesFixture, "es")).toBe("lince rojo, gato montés, lince americano");
    expect(commonNamesFor(speciesFixture, "en")).toBe("bobcat");
  });

  it("las demás fichas usan el nombre localizado y no tienen nombres comunes", () => {
    expect(displayName(areaFixture, "en")).toBe("Test reserve");
    expect(commonNamesFor(areaFixture, "en")).toBe("");
  });
});

describe("query string del listado", () => {
  it("omite filtros vacíos y conserva la paginación", () => {
    expect(buildLibraryQuery({ kind: "species", offset: 24, limit: 24 })).toBe(
      "kind=species&offset=24&limit=24",
    );
  });

  it("incluye texto y país cuando existen", () => {
    expect(
      buildLibraryQuery({ kind: "natural-area", q: "sierra", country: "MX", offset: 0, limit: 10 }),
    ).toBe("kind=natural-area&offset=0&limit=10&q=sierra&country=MX");
  });
});

describe("API de la biblioteca", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("pide el listado sin sesión y valida la respuesta", async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ entries: [speciesFixture], hasMore: false }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await listLibrary({ kind: "species", q: "lynx", offset: 0, limit: 24 });

    expect(result.entries).toHaveLength(1);
    const [url] = (fetchMock.mock.calls as unknown as [string][])[0] ?? [""];
    expect(url).toBe("/api/library?kind=species&offset=0&limit=24&q=lynx");
  });
});
