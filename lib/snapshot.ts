// Resumen de estadísticas que se guarda en la base de datos (para la tarjeta de compartir y el futuro ranking).

import { saveStats, type FeaturedAch, type StatsSnapshot } from "./db";
import { rarest, withIcons, type Profile } from "./profile";

export async function snapshotFromProfile(p: Profile): Promise<StatsSnapshot> {
  const top = await withIcons(rarest(p, 3));
  const featured: FeaturedAch[] = top.map((a) => ({ name: a.name, gameName: a.gameName, icon: a.icon ?? "", percent: a.percent }));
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

/** Guarda el resumen si el perfil es público y se ha podido leer entero. */
export async function recordStats(p: Profile, isOwner: boolean): Promise<void> {
  if (p.isPrivate || p.incomplete || p.games.length === 0) return;
  await saveStats(p.player.steamid, await snapshotFromProfile(p), isOwner);
}
