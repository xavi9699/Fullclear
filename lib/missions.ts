// Misiones diarias: tres al día (fácil, media y difícil), elegidas al azar para cada jugador.
// Se comprueban con la fecha real en que Steam registró cada logro, así que no se pueden falsear.

import { awardMission, getOrCreateMissionDay, hasDb } from "./db";
import type { Profile, UnlockedRef } from "./profile";
import { addDays, dayStartUnix, madridDay } from "./time";

export type Difficulty = "facil" | "media" | "dificil";

export type MissionKind =
  | "logros" // conseguir N logros
  | "rareza" // conseguir un logro por debajo de cierto % global
  | "juegos" // conseguir logros en N juegos distintos
  | "olvidado" // conseguir un logro en un juego sin logros nuevos desde hace 30 días
  | "completar"; // completar un juego al 100 %

export interface Mission {
  id: string;
  kind: MissionKind;
  difficulty: Difficulty;
  title: string;
  target: number;
  /** Para «rareza»: porcentaje global máximo. */
  maxPercent?: number;
  xp: number;
}

interface Template extends Omit<Mission, "id"> {
  weight: number;
}

// «Completa un juego al 100 %» no está en las diarias: es demasiado difícil para un solo día.
// Se reserva para las futuras misiones semanales (el tipo «completar» ya se sabe comprobar).
const CATALOG: Template[] = [
  { kind: "logros", difficulty: "facil", title: "Consigue 1 logro", target: 1, xp: 25, weight: 3 },
  { kind: "logros", difficulty: "facil", title: "Consigue 2 logros", target: 2, xp: 35, weight: 2 },
  { kind: "logros", difficulty: "media", title: "Consigue 3 logros", target: 3, xp: 60, weight: 3 },
  { kind: "logros", difficulty: "media", title: "Consigue 5 logros", target: 5, xp: 90, weight: 2 },
  { kind: "juegos", difficulty: "media", title: "Consigue logros en 2 juegos distintos", target: 2, xp: 70, weight: 2 },
  { kind: "rareza", difficulty: "media", title: "Consigue un logro poco común o mejor (menos del 50 %)", target: 1, maxPercent: 50, xp: 65, weight: 2 },
  { kind: "rareza", difficulty: "dificil", title: "Consigue un logro raro o mejor (menos del 20 %)", target: 1, maxPercent: 20, xp: 100, weight: 3 },
  { kind: "rareza", difficulty: "dificil", title: "Consigue un logro épico o mejor (menos del 5 %)", target: 1, maxPercent: 5, xp: 175, weight: 1 },
  { kind: "olvidado", difficulty: "dificil", title: "Consigue un logro en un juego que tenías abandonado (30 días sin logros)", target: 1, xp: 110, weight: 2 },
  { kind: "logros", difficulty: "dificil", title: "Consigue 8 logros", target: 8, xp: 130, weight: 1 },
];

/** Multiplicador de XP de las misiones según la racha: +10 % por día, hasta ×1,5. */
export function streakMultiplier(streak: number): number {
  return 1 + Math.min(Math.max(streak, 0), 5) * 0.1;
}

/** Sábado o domingo (hora de España): la XP de las misiones vale el doble. */
export function isWeekend(day: string): boolean {
  const [y, m, d] = day.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow === 0 || dow === 6;
}

export const WEEKEND_MULTIPLIER = 2;

/** XP base actual de una misión guardada (por si el catálogo cambió después de generarla). */
function currentBaseXp(m: Mission): number {
  const t = CATALOG.find((c) => c.difficulty === m.difficulty && c.kind === m.kind && c.target === m.target && (c.maxPercent ?? "") === (m.maxPercent ?? ""));
  return t?.xp ?? m.xp;
}

function seededRandom(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Las tres misiones de un jugador para un día (siempre las mismas para ese jugador y ese día). */
export function generateMissions(steamid: string, day: string): Mission[] {
  const rnd = seededRandom(`${steamid}:${day}`);
  const pick = (d: Difficulty): Mission => {
    const pool = CATALOG.filter((t) => t.difficulty === d);
    let r = rnd() * pool.reduce((s, t) => s + t.weight, 0);
    const t = pool.find((x) => (r -= x.weight) < 0) ?? pool[0];
    const { weight: _w, ...rest } = t;
    return { ...rest, id: `${d}:${t.kind}:${t.target}:${t.maxPercent ?? ""}` };
  };
  return [pick("facil"), pick("media"), pick("dificil")];
}

/** Progreso de una misión con los logros desbloqueados en el día indicado (hora de España). */
export function missionProgress(m: Mission, profile: Profile, day: string): number {
  const start = dayStartUnix(day);
  const end = dayStartUnix(addDays(day, 1));
  const today = profile.unlocked.filter((u) => u.unlocktime >= start && u.unlocktime < end);
  switch (m.kind) {
    case "logros":
      return today.length;
    case "rareza":
      return today.filter((u) => u.percent !== null && u.percent < (m.maxPercent ?? 100)).length;
    case "juegos":
      return new Set(today.map((u) => u.appid)).size;
    case "olvidado": {
      const limit = start - 30 * 86400;
      const byGame = new Map<number, UnlockedRef[]>();
      for (const u of profile.unlocked) byGame.set(u.appid, [...(byGame.get(u.appid) ?? []), u]);
      const games = new Set(today.map((u) => u.appid));
      let n = 0;
      for (const appid of games) {
        const before = (byGame.get(appid) ?? []).filter((u) => u.unlocktime > 0 && u.unlocktime < start);
        const last = Math.max(0, ...before.map((u) => u.unlocktime));
        if (before.length > 0 && last < limit) n++;
      }
      return n;
    }
    case "completar": {
      let n = 0;
      for (const g of profile.games) {
        if (!g.completed) continue;
        const last = Math.max(0, ...profile.unlocked.filter((u) => u.appid === g.appid).map((u) => u.unlocktime));
        if (last >= start && last < end) n++;
      }
      return n;
    }
  }
}

export interface MissionState extends Mission {
  progress: number;
  done: boolean;
  /** XP que da (o dio) con el multiplicador de la racha. */
  reward: number;
}

export interface MissionsView {
  day: string;
  missions: MissionState[];
  streak: number;
  bestStreak: number;
  multiplier: number;
  /** Multiplicador por racha (sin contar el fin de semana). */
  streakMultiplier: number;
  /** Fin de semana de XP doble en misiones. */
  weekend: boolean;
  /** XP concedida en esta visita (para sumarla al nivel que se muestra). */
  newlyAwarded: number;
  /** false si no hay base de datos: se ven las misiones pero no dan XP ni guardan racha. */
  persistent: boolean;
}

/** Racha vigente: si el último día completo fue antes de ayer, la racha se ha roto. */
export function currentStreak(streak: number, lastDay: string | null, today: string): number {
  if (!lastDay) return 0;
  return lastDay === today || lastDay === addDays(today, -1) ? streak : 0;
}

function toDayString(v: unknown): string | null {
  if (!v) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).slice(0, 10);
}

/**
 * Calcula el estado de las misiones de hoy y concede la XP de las que se acaban de cumplir.
 * Solo para el propio jugador (con su sesión iniciada).
 */
export async function syncMissions(
  profile: Profile,
  user: { streak: number; best_streak: number; last_streak_day: unknown } | null,
): Promise<MissionsView> {
  const steamid = profile.player.steamid;
  const day = madridDay();
  const persistent = hasDb() && user !== null;
  let missions = generateMissions(steamid, day);
  let completed: string[] = [];

  if (persistent) {
    const row = await getOrCreateMissionDay(steamid, day, missions);
    if (row) {
      missions = row.missions as Mission[];
      completed = row.completed;
    }
  }

  const lastDay = toDayString(user?.last_streak_day);
  let streak = currentStreak(user?.streak ?? 0, lastDay, day);
  // El multiplicador usa la racha de días anteriores (la de hoy aún se está jugando).
  const previousStreak = lastDay === day ? Math.max(0, streak - 1) : streak;
  const weekend = isWeekend(day);
  const sMult = streakMultiplier(previousStreak);
  const multiplier = sMult * (weekend ? WEEKEND_MULTIPLIER : 1);

  let newlyAwarded = 0;
  const states: MissionState[] = [];
  for (const m of missions) {
    const progress = Math.min(m.target, missionProgress(m, profile, day));
    const reward = Math.round(currentBaseXp(m) * multiplier);
    let done = completed.includes(m.id);
    if (!done && progress >= m.target && persistent) {
      const r = await awardMission(steamid, day, m.id, reward, missions.length);
      if (r.awarded) {
        done = true;
        newlyAwarded += reward;
        completed = [...completed, m.id];
        if (r.streak > 0) streak = r.streak;
      }
    }
    states.push({ ...m, progress, done: done || (!persistent && progress >= m.target), reward });
  }

  return {
    day,
    missions: states,
    streak,
    bestStreak: Math.max(user?.best_streak ?? 0, streak),
    multiplier,
    streakMultiplier: sMult,
    weekend,
    newlyAwarded,
    persistent,
  };
}
