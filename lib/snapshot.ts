// Resumen de estadísticas que se guarda en la base de datos (tarjeta de compartir, XP diaria y futuro ranking).

import { getFeatured, recordDailyXp, saveStats, type FeaturedAch, type StatsSnapshot } from "./db";
import { rarest, withIcons, type Profile, type UnlockedRef } from "./profile";
import { madridDay } from "./time";
import { levelFromXp } from "./xp";

/** Logros destacados: los que eligió el jugador y, si no eligió ninguno, sus logros más raros. */
export async function featuredFor(p: Profile, n: number): Promise<{ items: UnlockedRef[]; chosen: boolean }> {
  const picks = p.account ? await getFeatured(p.player.steamid) : [];
  const chosen = picks
    .map((f) => p.unlocked.find((u) => u.appid === f.appid && u.apiname === f.apiname))
    .filter((u): u is UnlockedRef => Boolean(u));
  if (chosen.length > 0) return { items: await withIcons(chosen.slice(0, n)), chosen: true };
  return { items: await withIcons(rarest(p, n)), chosen: false };
}

export async function snapshotFromProfile(p: Profile): Promise<StatsSnapshot> {
  const { items } = await featuredFor(p, 3);
  const featured: FeaturedAch[] = items.map((a) => ({ name: a.name, gameName: a.gameName, icon: a.icon ?? "", percent: a.percent }));
  return {
    name: p.player.personaname,
    avatar: p.player.avatarfull,
    totalXp: p.level.totalXp,
    level: p.level.level,
    prestige: p.level.prestige,
    unlocked: p.totals.unlocked,
    completed: p.totals.completed,
    started: p.totals.started,
    legendary: p.totals.byTier.legendario,
    avgRarity: p.totals.avgRarity,
    featured,
  };
}

/**
 * Guarda el resumen y la XP del día si el perfil es público y se ha podido leer entero.
 * `extraMissionXp`: XP de misiones concedida en esta misma visita (aún no estaba en el perfil).
 */
export async function recordStats(p: Profile, isOwner: boolean, extraMissionXp = 0): Promise<void> {
  // Si aún quedan juegos por analizar, se espera a tenerlos todos (si no, la XP del día y el ranking saldrían mal).
  if (p.isPrivate || p.incomplete || p.pending > 0 || p.games.length === 0) return;
  const snap = await snapshotFromProfile(p);
  if (extraMissionXp > 0) {
    const lvl = levelFromXp(snap.totalXp + extraMissionXp);
    snap.totalXp = lvl.totalXp;
    snap.level = lvl.level;
    snap.prestige = lvl.prestige;
  }
  const saved = await saveStats(p.player.steamid, snap, isOwner);
  if (saved) {
    await recordDailyXp(p.player.steamid, madridDay(), p.totals.achievementXp, p.totals.missionXp + extraMissionXp, p.totals.unlocked);
  }
}
