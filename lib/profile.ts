// Calcula el perfil completo de un jugador: progreso por juego, XP, nivel y logros destacados.

import {
  getGlobalPercents,
  getOwnedGames,
  getPlayer,
  getPlayerAchievements,
  getSchema,
  type OwnedGame,
  type PlayerSummary,
} from "./steam";
import { COMPLETION_BONUS, levelFromXp, tierFor, type LevelInfo, type TierKey } from "./xp";
import { getUser, getUserGames, hasDb, saveUserGames, type StoredGame, type StoredUnlock, type UserRow } from "./db";

export interface GameSummary {
  appid: number;
  name: string;
  playtimeMinutes: number;
  lastPlayed: number;
  total: number;
  unlocked: number;
  pct: number;
  xp: number;
  completed: boolean;
}

export interface UnlockedRef {
  appid: number;
  gameName: string;
  apiname: string;
  name: string;
  description: string;
  percent: number | null;
  unlocktime: number;
  xp: number;
  icon?: string;
}

export interface Profile {
  player: PlayerSummary;
  isPrivate: boolean;
  /** Juegos que tiene en su cuenta (con o sin logros). */
  ownedCount: number;
  games: GameSummary[];
  totals: {
    unlocked: number;
    achievements: number;
    completed: number;
    started: number;
    /** XP total: la de los logros más la de las misiones. */
    xp: number;
    achievementXp: number;
    missionXp: number;
    avgRarity: number | null;
    byTier: Record<TierKey, number>;
  };
  level: LevelInfo;
  unlocked: UnlockedRef[];
  /** true si el jugador tiene tantos juegos que solo se han analizado los más jugados. */
  truncated: boolean;
  /** true si Steam iba lento y algunos juegos no se han podido leer a tiempo. */
  incomplete: boolean;
  /** Cuenta de FullClear (si el jugador se ha registrado y hay base de datos). */
  account: UserRow | null;
}

/** Máximo de juegos que se analizan por perfil (los más jugados primero). */
const MAX_GAMES = 400;
const CONCURRENCY = 8;
/** Tiempo máximo para analizar un perfil: después se muestra lo que haya (Vercel corta a los 60 s). */
const TIME_BUDGET_MS = 40000;

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}

export async function getProfile(steamid: string): Promise<Profile | null> {
  const [player, account] = await Promise.all([getPlayer(steamid), getUser(steamid)]);
  if (!player) return null;

  const byTier: Record<TierKey, number> = { legendario: 0, epico: 0, raro: 0, pocoComun: 0, comun: 0 };
  const empty: Profile = {
    player,
    isPrivate: true,
    ownedCount: 0,
    games: [],
    totals: { unlocked: 0, achievements: 0, completed: 0, started: 0, xp: 0, achievementXp: 0, missionXp: 0, avgRarity: null, byTier },
    level: levelFromXp(0),
    unlocked: [],
    truncated: false,
    incomplete: false,
    account,
  };
  if (player.communityvisibilitystate !== 3) return empty;

  const owned = await getOwnedGames(steamid);
  if (owned.length === 0) return empty;

  // Si el jugador oculta su tiempo de juego, Steam devuelve 0 horas en todos los juegos:
  // en ese caso no se puede filtrar por horas y se analizan todos los juegos con logros.
  const playtimeVisible = owned.some((g) => g.playtime_forever > 0);
  const candidates = owned
    .filter((g) => g.has_community_visible_stats !== false && (!playtimeVisible || g.playtime_forever > 0))
    .sort((a, b) => b.playtime_forever - a.playtime_forever || (b.rtime_last_played ?? 0) - (a.rtime_last_played ?? 0));
  const truncated = candidates.length > MAX_GAMES;
  const analysed = candidates.slice(0, MAX_GAMES);

  const unlocked: UnlockedRef[] = [];
  const deadline = Date.now() + TIME_BUDGET_MS;
  let incomplete = false;

  // Usuarios registrados: se reutiliza el progreso guardado de los juegos que no se han jugado desde la última vez.
  // Así, después de la primera visita, solo se pregunta a Steam por los juegos que han cambiado.
  const useStore = hasDb() && account !== null;
  const stored = useStore ? await getUserGames(steamid) : new Map<number, StoredGame>();
  const toSave: Omit<StoredGame, "updated_at">[] = [];
  const now = Date.now();

  const results = await pool(analysed, CONCURRENCY, async (g: OwnedGame): Promise<GameSummary | null> => {
    const lastPlayed = g.rtime_last_played ?? 0;
    const prev = stored.get(g.appid);
    // La rareza de los logros cambia poco a poco: se refresca cada 7 días (1 día si el juego salió sin logros).
    const maxAge = (prev?.total ?? 1) === 0 ? 86400000 : 7 * 86400000;
    const fresh = prev && prev.last_played === lastPlayed && now - new Date(prev.updated_at).getTime() < maxAge;

    let total: number;
    let mineUnlocked: StoredUnlock[];
    if (fresh) {
      total = prev.total;
      mineUnlocked = prev.unlocked;
    } else {
      if (Date.now() > deadline) {
        incomplete = true;
        return null;
      }
      const [mine, percents] = await Promise.all([getPlayerAchievements(steamid, g.appid), getGlobalPercents(g.appid)]);
      total = mine?.length ?? 0;
      mineUnlocked = (mine ?? [])
        .filter((a) => a.achieved === 1)
        .map((a) => ({ a: a.apiname, n: a.name || a.apiname, t: a.unlocktime, p: percents[a.apiname] ?? null }));
      if (useStore) toSave.push({ appid: g.appid, last_played: lastPlayed, total, unlocked: mineUnlocked });
    }
    if (total === 0) return null;

    let xp = 0;
    for (const a of mineUnlocked) {
      const tier = tierFor(a.p);
      xp += tier.xp;
      byTier[tier.key]++;
      unlocked.push({
        appid: g.appid,
        gameName: g.name,
        apiname: a.a,
        name: a.n,
        description: "",
        percent: a.p,
        unlocktime: a.t,
        xp: tier.xp,
      });
    }
    const got = mineUnlocked.length;
    const completed = got === total;
    if (completed) xp = Math.round(xp * (1 + COMPLETION_BONUS));
    return {
      appid: g.appid,
      name: g.name,
      playtimeMinutes: g.playtime_forever,
      lastPlayed,
      total,
      unlocked: got,
      pct: Math.floor((got / total) * 100),
      xp,
      completed,
    };
  });

  if (toSave.length > 0) await saveUserGames(steamid, toSave);

  const games = results.filter((g): g is GameSummary => g !== null);
  const achievementXp = games.reduce((s, g) => s + g.xp, 0);
  const missionXp = account?.mission_xp ?? 0;
  const totalXp = achievementXp + missionXp;
  const withPct = unlocked.filter((u) => u.percent !== null);
  const avgRarity = withPct.length ? withPct.reduce((s, u) => s + (u.percent ?? 0), 0) / withPct.length : null;

  return {
    player,
    isPrivate: false,
    ownedCount: owned.length,
    games,
    totals: {
      unlocked: unlocked.length,
      achievements: games.reduce((s, g) => s + g.total, 0),
      completed: games.filter((g) => g.completed).length,
      started: games.filter((g) => g.unlocked > 0).length,
      xp: totalXp,
      achievementXp,
      missionXp,
      avgRarity,
      byTier,
    },
    level: levelFromXp(totalXp),
    unlocked,
    truncated,
    incomplete,
    account,
  };
}

/** Añade los iconos (del esquema de cada juego) a una lista corta de logros. */
export async function withIcons(items: UnlockedRef[]): Promise<UnlockedRef[]> {
  const appids = [...new Set(items.map((i) => i.appid))];
  const schemas = new Map(await Promise.all(appids.map(async (id) => [id, await getSchema(id)] as const)));
  return items.map((i) => {
    const s = schemas.get(i.appid)?.find((a) => a.name === i.apiname);
    return s ? { ...i, icon: s.icon, name: s.displayName || i.name, description: s.description || i.description } : i;
  });
}

export function rarest(p: Profile, n: number): UnlockedRef[] {
  return [...p.unlocked].filter((u) => u.percent !== null).sort((a, b) => (a.percent ?? 100) - (b.percent ?? 100)).slice(0, n);
}

export function recent(p: Profile, n: number): UnlockedRef[] {
  return [...p.unlocked].sort((a, b) => b.unlocktime - a.unlocktime).slice(0, n);
}
