/**
 * Revisión de la biblioteca por una persona: lista los borradores y publica uno tras revisarlo.
 * Publicar fija la fecha de revisión a la de hoy; no hay publicación automática.
 *
 * Uso (desde apps/server):
 *   pnpm --filter @namazu/server library:review -- list
 *   pnpm --filter @namazu/server library:review -- publish <id>
 */
import { connectDatabase, disconnectDatabase } from "../src/db.js";
import type { LibraryEntry } from "@namazu/shared";
import { mongoLibraryRepository } from "../src/modules/library/library.repository.js";
import { LibraryService } from "../src/modules/library/library.service.js";

function describeEntry(entry: LibraryEntry): string {
  const label = entry.kind === "species" ? entry.scientificName : entry.name.es;
  return `${entry.id}  ${entry.kind.padEnd(12)}  ${label}  (${entry.source.url})`;
}

async function main(): Promise<void> {
  // pnpm reenvía el separador "--" como argumento literal: se descarta.
  const [command, id] = process.argv.slice(2).filter((arg) => arg !== "--");
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Falta MONGODB_URI (ver .env.example)");
  if (command !== "list" && !(command === "publish" && id)) {
    throw new Error("Uso: library-review -- list | library-review -- publish <id>");
  }

  await connectDatabase(uri);
  try {
    const service = new LibraryService(mongoLibraryRepository);
    if (command === "list") {
      const drafts = await service.listDrafts();
      console.log(
        drafts.length === 0
          ? "No hay borradores pendientes."
          : drafts.map(describeEntry).join("\n"),
      );
    } else if (id) {
      const published = await service.publish(id);
      console.log(`Publicada: ${describeEntry(published)}`);
      console.log(`Fecha de revisión: ${published.reviewedAt ?? "sin fecha"}`);
    }
  } finally {
    await disconnectDatabase();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
