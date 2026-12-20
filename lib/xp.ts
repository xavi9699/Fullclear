// Sistema de experiencia de FullClear.
// La XP de cada logro depende de su rareza (el % global de jugadores de Steam que lo tienen).

export type TierKey = "comun" | "pocoComun" | "raro" | "epico" | "legendario";

export interface Tier {
  key: TierKey;
  label: string;
  color: string;
  xp: number;
}

export const TIERS: Record<TierKey, Tier> = {
  legendario: { key: "legendario", label: "Legendario", color: "#D9B25F", xp: 400 },
  epico: { key: "epico", label: "Épico", color: "#A77BE6", xp: 150 },
  raro: { key: "raro", label: "Raro", color: "#5B9BE0", xp: 60 },
  pocoComun: { key: "pocoComun", label: "Poco común", color: "#5FB37D", xp: 25 },
  comun: { key: "comun", label: "Común", color: "#9AA3B2", xp: 10 },
};

export const TIER_ORDER: TierKey[] = ["legendario", "epico", "raro", "pocoComun", "comun"];

export function tierFor(percent: number | null | undefined): Tier {
  const p = typeof percent === "number" && !Number.isNaN(percent) ? percent : 100;
  if (p < 1) return TIERS.legendario;
  if (p < 5) return TIERS.epico;
  if (p < 20) return TIERS.raro;
  if (p < 50) return TIERS.pocoComun;
  return TIERS.comun;
}

/** Bonus por completar un juego al 100 %: un 25 % extra de la XP de sus logros. */
export const COMPLETION_BONUS = 0.25;

/** XP necesaria para pasar del nivel `level` al siguiente. Crece poco a poco. */
export function xpForNextLevel(level: number): number {
  return Math.round(40 * Math.pow(level, 1.15));
}

export const LEVELS_PER_PRESTIGE = 100;

export interface LevelInfo {
  totalXp: number;
  /** Nivel absoluto (sin contar prestigios). */
  absoluteLevel: number;
  /** Nivel visible dentro del prestigio actual (1–100). */
  level: number;
  prestige: number;
  xpIntoLevel: number;
  xpNeeded: number;
}

export function levelFromXp(totalXp: number): LevelInfo {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  // Límite de seguridad muy alto para no entrar en bucles infinitos.
  while (level < 100000) {
    const need = xpForNextLevel(level);
    if (remaining < need) break;
    remaining -= need;
    level++;
  }
  const prestige = Math.floor((level - 1) / LEVELS_PER_PRESTIGE);
  const visible = ((level - 1) % LEVELS_PER_PRESTIGE) + 1;
  return {
    totalXp: Math.floor(totalXp),
    absoluteLevel: level,
    level: visible,
    prestige,
    xpIntoLevel: remaining,
    xpNeeded: xpForNextLevel(level),
  };
}

const ROMAN: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

export function roman(n: number): string {
  let out = "";
  let x = n;
  for (const [v, s] of ROMAN) {
    while (x >= v) {
      out += s;
      x -= v;
    }
  }
  return out;
}

/** Rangos según el nivel dentro del prestigio actual. */
export const RANKS: { from: number; name: string }[] = [
  { from: 1, name: "Novato" },
  { from: 10, name: "Aprendiz" },
  { from: 20, name: "Explorador" },
  { from: 30, name: "Cazador" },
  { from: 45, name: "Veterano" },
  { from: 60, name: "Experto" },
  { from: 75, name: "Maestro" },
  { from: 90, name: "Élite" },
  { from: 100, name: "Leyenda" },
];

export function rankFor(level: number): { current: string; next: { name: string; level: number } | null } {
  let idx = 0;
  RANKS.forEach((r, i) => {
    if (level >= r.from) idx = i;
  });
  const next = RANKS[idx + 1];
  return { current: RANKS[idx].name, next: next ? { name: next.name, level: next.from } : null };
}
