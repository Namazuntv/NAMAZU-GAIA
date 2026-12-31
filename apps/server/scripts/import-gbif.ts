/**
 * Importa especies desde la taxonomía de GBIF como BORRADORES. Nunca publica: cada ficha
 * necesita revisión humana antes de aparecer en la biblioteca (ver library-review.ts).
 *
 * Uso (desde apps/server, con MONGODB_URI en el .env de la raíz):
 *   pnpm --filter @namazu/server library:import -- --query "Puma" --limit 20
 */
import { connectDatabase, disconnectDatabase } from "../src/db.js";
import {
  GBIF_BACKBONE_DATASET_KEY,
  gbifSearchSchema,
  mapGbifSpecies,
} from "../src/modules/library/gbif.mapper.js";
import { mongoLibraryRepository } from "../src/modules/library/library.repository.js";
import { LibraryService } from "../src/modules/library/library.service.js";

function argValue(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function main(): Promise<void> {
  const query = argValue("query");
  if (!query) throw new Error('Indica una búsqueda: --query "Puma"');
  const limit = Math.min(Math.max(Number(argValue("limit") ?? 20), 1), 100);
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Falta MONGODB_URI (ver .env.example)");

  const url = new URL("https://api.gbif.org/v1/species/search");
  url.search = new URLSearchParams({
    q: query,
    rank: "SPECIES",
    datasetKey: GBIF_BACKBONE_DATASET_KEY,
    limit: String(limit),
  }).toString();

  const res = await fetch(url, { headers: { "User-Agent": "NAMAZU-GAIA-importer" } });
  if (!res.ok) throw new Error(`GBIF respondió ${res.status}`);
  const parsed = gbifSearchSchema.parse(await res.json());
  const drafts = parsed.results.map(mapGbifSpecies).filter((d) => d !== null);

  await connectDatabase(uri);
  try {
    const service = new LibraryService(mongoLibraryRepository);
    const counts = { created: 0, updated: 0, kept: 0 };
    for (const draft of drafts) {
      const result = await service.saveDraft(draft);
      counts[result.action] += 1;
    }
    console.log(
      `GBIF "${query}": ${parsed.results.length} resultados, ${drafts.length} nombres aceptados. ` +
        `Creados ${counts.created}, actualizados ${counts.updated}, sin cambios (ya publicados) ${counts.kept}.`,
    );
  } finally {
    await disconnectDatabase();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
