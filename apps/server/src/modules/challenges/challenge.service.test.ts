import { describe, expect, it } from "vitest";
import { createInMemoryRepos } from "../../testing/in-memory.js";
import { CHALLENGE_DEFINITIONS, seedChallenges } from "./challenge.seed.js";
import { ChallengeService } from "./challenge.service.js";

const USER = "user-1";

/** Reloj controlable: cada prueba avanza los días a mano. */
function setup() {
  const clock = { now: new Date("2026-06-08T12:00:00.000Z") };
  const { repos, stores } = createInMemoryRepos();
  const service = new ChallengeService({ challenges: repos.challenges, now: () => clock.now });
  const goTo = (day: string) => {
    clock.now = new Date(`${day}T12:00:00.000Z`);
  };
  return { service, repos, stores, goTo };
}

async function idOf(repos: ReturnType<typeof setup>["repos"], key: string): Promise<string> {
  const challenge = (await repos.challenges.listActive()).find((c) => c.key === key);
  if (!challenge) throw new Error(`reto ${key} no sembrado`);
  return challenge.id;
}

describe("catálogo", () => {
  it("se siembra sin duplicar al repetir la carga", async () => {
    const { service, repos } = setup();
    await seedChallenges(repos.challenges);
    await seedChallenges(repos.challenges);
    const list = await service.list();
    expect(list).toHaveLength(CHALLENGE_DEFINITIONS.length);
  });

  it("sin usuario no muestra progreso ni la clave interna", async () => {
    const { service, repos } = setup();
    await seedChallenges(repos.challenges);
    const [first] = await service.list();
    expect(first).toMatchObject({ progressDays: 0, completed: false, checkedInToday: false });
    expect(first).not.toHaveProperty("key");
  });
});

describe("registro diario", () => {
  it("cuenta un día una sola vez aunque se repita el mismo día", async () => {
    const { service, repos } = setup();
    await seedChallenges(repos.challenges);
    const id = await idOf(repos, "bici-o-pie");

    const first = await service.checkIn(USER, id);
    expect(first).toEqual({
      challengeId: id,
      progressDays: 1,
      completed: false,
      alreadyChecked: false,
      pointsEarned: 0,
    });

    const again = await service.checkIn(USER, id);
    expect(again).toMatchObject({ progressDays: 1, alreadyChecked: true, pointsEarned: 0 });
  });

  it("da los puntos solo en el registro que completa el reto", async () => {
    const { service, repos, goTo } = setup();
    await seedChallenges(repos.challenges);
    const id = await idOf(repos, "bici-o-pie"); // 3 días, 10 puntos

    goTo("2026-06-08");
    await service.checkIn(USER, id);
    goTo("2026-06-09");
    await service.checkIn(USER, id);
    goTo("2026-06-10");
    const completing = await service.checkIn(USER, id);
    expect(completing).toMatchObject({ progressDays: 3, completed: true, pointsEarned: 10 });

    goTo("2026-06-11");
    const afterCompleting = await service.checkIn(USER, id);
    expect(afterCompleting).toMatchObject({ progressDays: 3, completed: true, pointsEarned: 0 });
  });

  it("responde 404 para un reto desconocido o inactivo", async () => {
    const { service, repos, stores } = setup();
    await seedChallenges(repos.challenges);
    await expect(service.checkIn(USER, "no-existe")).rejects.toMatchObject({ statusCode: 404 });

    const id = await idOf(repos, "composta");
    stores.challenges.get(id)!.active = false;
    await expect(service.checkIn(USER, id)).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe("progreso y resumen", () => {
  it("el listado con usuario refleja el registro de hoy", async () => {
    const { service, repos } = setup();
    await seedChallenges(repos.challenges);
    const id = await idOf(repos, "separar-papel");
    await service.checkIn(USER, id);

    const list = await service.list(USER);
    const entry = list.find((c) => c.id === id);
    expect(entry).toMatchObject({ progressDays: 1, checkedInToday: true, completed: false });
    expect(list.find((c) => c.id !== id)).toMatchObject({ checkedInToday: false });
  });

  it("suma los puntos de los retos completados y cuenta la racha", async () => {
    const { service, repos, goTo } = setup();
    await seedChallenges(repos.challenges);
    const bici = await idOf(repos, "bici-o-pie"); // 3 días, 10 puntos
    expect(await service.summary(USER)).toEqual({
      points: 0,
      currentStreak: 0,
      longestStreak: 0,
      completedCount: 0,
    });

    for (const day of ["2026-06-08", "2026-06-09", "2026-06-10"]) {
      goTo(day);
      await service.checkIn(USER, bici);
    }
    expect(await service.summary(USER)).toEqual({
      points: 10,
      currentStreak: 3,
      longestStreak: 3,
      completedCount: 1,
    });
  });

  it("la racha sigue viva hasta ayer y se rompe después", async () => {
    const { service, repos, goTo } = setup();
    await seedChallenges(repos.challenges);
    const id = await idOf(repos, "apagar-luces");

    goTo("2026-06-09");
    await service.checkIn(USER, id);

    goTo("2026-06-10");
    expect((await service.summary(USER)).currentStreak).toBe(1);

    goTo("2026-06-12");
    expect((await service.summary(USER)).currentStreak).toBe(0);
    expect((await service.summary(USER)).longestStreak).toBe(1);
  });
});

describe("exportación y borrado", () => {
  it("exporta los registros del usuario y borra solo los suyos", async () => {
    const { service, repos } = setup();
    await seedChallenges(repos.challenges);
    const id = await idOf(repos, "composta");
    await service.checkIn(USER, id);
    await service.checkIn("otro-usuario", id);

    const exported = await service.dataSource.exportFor(USER);
    expect(exported).toEqual({ checkIns: [{ challengeId: id, date: "2026-06-08" }] });

    await service.dataSource.deleteFor(USER);
    expect(await service.dataSource.exportFor(USER)).toEqual({ checkIns: [] });
    expect(await service.dataSource.exportFor("otro-usuario")).toEqual({
      checkIns: [{ challengeId: id, date: "2026-06-08" }],
    });
  });
});
