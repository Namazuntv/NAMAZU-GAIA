import {
  type CarbonCatalog,
  type CarbonEntry,
  type CarbonInput,
  type CarbonResult,
} from "@namazu/shared";
import { notFound } from "../../core/errors.js";
import type { UserDataSource } from "../profile/profile.service.js";
import type { UserRepository } from "../users/user.repository.js";
import { calculateFootprint } from "./calculator.js";
import { FactorCatalog } from "./catalog.js";
import type { CarbonEntryRepository } from "./entry.repository.js";
import type { FactorRepository } from "./factor.repository.js";
import type { SeedData } from "./seed.js";

export interface CarbonServiceDeps {
  factors: FactorRepository;
  entries: CarbonEntryRepository;
  users: UserRepository;
  seed: SeedData;
  now?: () => Date;
}

const MAX_HISTORY = 500;

function currentPeriod(now: Date): string {
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${now.getUTCFullYear()}-${month}`;
}

export class CarbonService {
  private catalogPromise: Promise<FactorCatalog> | undefined;
  private readonly now: () => Date;

  constructor(private readonly deps: CarbonServiceDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  /** Carga los factores una vez y los reutiliza. Si falla, se reintenta en la siguiente petición. */
  private loadCatalog(): Promise<FactorCatalog> {
    this.catalogPromise ??= this.deps.factors
      .findAll()
      .then((records) => new FactorCatalog(records, this.deps.seed))
      .catch((err: unknown) => {
        this.catalogPromise = undefined;
        throw err;
      });
    return this.catalogPromise;
  }

  async getCatalog(): Promise<CarbonCatalog> {
    return (await this.loadCatalog()).toCatalog();
  }

  /**
   * País para el cálculo: el que envía la petición; si no envía ninguno, el del perfil;
   * si tampoco hay perfil, null (promedio global).
   */
  private async resolveCountry(
    input: CarbonInput,
    userId: string | undefined,
  ): Promise<string | null> {
    if (input.country !== undefined) return input.country;
    if (!userId) return null;
    const user = await this.deps.users.findById(userId);
    return user?.countryCode ?? null;
  }

  async calculate(input: CarbonInput, userId?: string): Promise<CarbonResult> {
    const catalog = await this.loadCatalog();
    const country = await this.resolveCountry(input, userId);
    return calculateFootprint(input, catalog, country);
  }

  /** Recalcula en el servidor antes de guardar: nunca se confía en un total enviado por el cliente. */
  async save(userId: string, input: CarbonInput): Promise<CarbonEntry> {
    const result = await this.calculate(input, userId);
    const stored = await this.deps.entries.create({
      userId,
      period: input.period ?? currentPeriod(this.now()),
      countryCode: result.countryCode,
      totalKgCo2e: result.totalKgCo2e,
      byCategory: result.byCategory,
      lines: result.lines,
    });
    return {
      id: stored.id,
      period: stored.period,
      createdAt: stored.createdAt,
      countryCode: stored.countryCode,
      totalKgCo2e: stored.totalKgCo2e,
      byCategory: stored.byCategory,
      lines: stored.lines,
    };
  }

  async list(userId: string): Promise<CarbonEntry[]> {
    const entries = await this.deps.entries.listByUser(userId, MAX_HISTORY);
    return entries.map(({ userId: _owner, ...entry }) => entry);
  }

  async remove(userId: string, id: string): Promise<void> {
    const deleted = await this.deps.entries.deleteForUser(userId, id);
    if (!deleted) throw notFound("Cálculo no encontrado");
  }

  /** Registro en el exportador y borrado de cuenta del perfil (plan, sección 11). */
  get dataSource(): UserDataSource {
    return {
      name: "calculations",
      exportFor: (userId) => this.list(userId),
      deleteFor: (userId) => this.deps.entries.deleteAllForUser(userId),
    };
  }
}
