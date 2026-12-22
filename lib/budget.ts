// Presupuesto diario de consultas a la API de Steam.
//
// Valve permite unas 100.000 consultas al día por clave. La primera visita de un jugador con muchos juegos
// puede gastar cientos, así que se lleva la cuenta (en la base de datos) y, según lo gastado hoy, se limita
// cuántos juegos nuevos se analizan en cada visita. Así, si un día entra muchísima gente de golpe, la web
// sigue funcionando: va más despacio y, como mucho, deja el resto de bibliotecas para el día siguiente.

import { addSteamUsage, getSteamUsage, hasDb } from "./db";

/** Consultas que nos permitimos al día (por debajo del límite real de Valve, con margen). */
export const DAILY_BUDGET = Number(process.env.STEAM_DAILY_BUDGET) || 80000;

/** ok: normal · low: queda poco, se analizan menos juegos por visita · full: solo se usan datos guardados. */
export type BudgetLevel = "ok" | "low" | "full";

export interface SteamUsage {
  used: number;
  budget: number;
  level: BudgetLevel;
}

/** Día del contador. Se usa el día UTC, que es como suelen contar los límites diarios de las API. */
function usageDay(): string {
  return new Date().toISOString().slice(0, 10);
}

function levelFor(used: number): BudgetLevel {
  if (used >= DAILY_BUDGET * 0.95) return "full";
  if (used >= DAILY_BUDGET * 0.75) return "low";
  return "ok";
}

// Copia en memoria durante unos segundos, para no consultar la base de datos en cada visita.
let cached: { day: string; used: number; at: number } | null = null;
const CACHE_MS = 15000;

export async function steamUsage(): Promise<SteamUsage> {
  const day = usageDay();
  if (!cached || cached.day !== day || Date.now() - cached.at > CACHE_MS) {
    const used = hasDb() ? await getSteamUsage(day) : cached?.day === day ? cached.used : 0;
    cached = { day, used, at: Date.now() };
  }
  return { used: cached.used, budget: DAILY_BUDGET, level: levelFor(cached.used) };
}

/** Apunta consultas gastadas. */
export async function recordSteamUsage(calls: number): Promise<void> {
  if (calls <= 0) return;
  const day = usageDay();
  const total = await addSteamUsage(day, calls);
  const base = cached?.day === day ? cached.used : 0;
  cached = { day, used: total ?? base + calls, at: total === null ? (cached?.at ?? Date.now()) : Date.now() };
}

/**
 * Máximo de juegos que se pueden pedir a Steam en una visita.
 * Los usuarios registrados guardan lo analizado, así que en cada visita se avanza un poco más;
 * los perfiles de gente no registrada no se guardan y por eso se analizan menos juegos.
 */
export function fetchCap(level: BudgetLevel, registered: boolean): number {
  const forced = Number(process.env.STEAM_FETCH_CAP);
  if (forced > 0 && level !== "full") return registered ? forced : Math.max(1, Math.floor(forced / 2));
  if (level === "full") return 0;
  if (level === "low") return registered ? 25 : 10;
  return registered ? 80 : 40;
}
