import { z } from "zod";
import {
  carbonCatalogSchema,
  carbonEntrySchema,
  carbonResultSchema,
  type CarbonCatalog,
  type CarbonEntry,
  type CarbonInput,
  type CarbonResult,
} from "@namazu/shared";
import { apiRequest } from "../../lib/api";

const entriesSchema = z.object({ entries: z.array(carbonEntrySchema) });

/** Catálogo público: campos, países con datos y fuentes con su licencia. */
export function getCatalog(): Promise<CarbonCatalog> {
  return apiRequest("/carbon/catalog", carbonCatalogSchema, { auth: false });
}

/** Cálculo sin guardar. Con sesión, el servidor usa el país del perfil si la petición no envía uno. */
export function calculate(input: CarbonInput): Promise<CarbonResult> {
  return apiRequest("/carbon/calculate", carbonResultSchema, { method: "POST", body: input });
}

/** Guarda el cálculo. El servidor lo recalcula: el total del cliente no se usa. */
export function saveEntry(input: CarbonInput): Promise<CarbonEntry> {
  return apiRequest("/carbon/entries", carbonEntrySchema, { method: "POST", body: input });
}

export function listEntries(): Promise<CarbonEntry[]> {
  return apiRequest("/carbon/entries", entriesSchema).then((data) => data.entries);
}

export function deleteEntry(id: string): Promise<void> {
  return apiRequest(`/carbon/entries/${encodeURIComponent(id)}`, null, { method: "DELETE" });
}
