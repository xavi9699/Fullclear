// Tarjeta para compartir un perfil: la imagen que aparece al pegar el enlace en Discord, WhatsApp, X…

import { OG_SIZE, brandCard, profileCard, type ProfileCardData } from "@/lib/og";
import { getUser } from "@/lib/db";
import { getProfile, rarest, withIcons } from "@/lib/profile";
import { getPlayer, isSteamId64, resolveSteamId } from "@/lib/steam";

export const alt = "Tarjeta de cazador de logros en FullClear";
export const size = OG_SIZE;
export const contentType = "image/png";

/** Espera como mucho `ms`: las redes sociales no esperan mucho por una imagen. */
function within<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p.catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

async function cardData(id: string): Promise<ProfileCardData | null> {
  // 1) Resumen guardado en la base de datos: lo más rápido.
  const row = await getUser(id);
  if (row?.stats_updated_at) {
    return {
      name: row.name, avatar: row.avatar, level: row.level, prestige: row.prestige,
      unlocked: row.unlocked, completed: row.completed, legendary: row.legendary, featured: row.featured ?? [],
    };
  }
  // 2) Calcularlo desde Steam, si da tiempo.
  const profile = await within(getProfile(id), 6000);
  if (profile && !profile.isPrivate && profile.games.length > 0) {
    const featured = await within(withIcons(rarest(profile, 3)), 2000);
    return {
      name: profile.player.personaname, avatar: profile.player.avatarfull, level: profile.level.level, prestige: profile.level.prestige,
      unlocked: profile.totals.unlocked, completed: profile.totals.completed, legendary: profile.totals.byTier.legendario,
      featured: (featured ?? []).map((a) => ({ name: a.name, gameName: a.gameName, icon: a.icon ?? "", percent: a.percent })),
    };
  }
  // 3) Al menos el nombre y el avatar.
  const player = profile?.player ?? (await within(getPlayer(id), 3000));
  if (!player) return null;
  return { name: player.personaname, avatar: player.avatarfull, level: null, prestige: 0, unlocked: null, completed: null, legendary: null, featured: [] };
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const input = decodeURIComponent(raw);
  const id = isSteamId64(input) ? input : await within(resolveSteamId(input), 3000);
  const data = id ? await cardData(id).catch(() => null) : null;
  return data ? profileCard(data) : brandCard();
}
