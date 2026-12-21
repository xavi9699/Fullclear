"use server";

import { updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionSteamId, SESSION_COOKIE } from "@/lib/session";
import { getPlayer, tags } from "@/lib/steam";
import { claimSync, deleteUser, ensureUser, setFeatured, setManualMarks, setPinned, setPreferences } from "@/lib/db";

/** Segundos mínimos entre dos sincronizaciones con Steam del mismo usuario (protege el límite diario de la API). */
const SYNC_COOLDOWN = 60;
import { getOwnedGames } from "@/lib/steam";

/**
 * «Sincronizar ahora»: borra la copia guardada de los logros de un juego (y de la lista de juegos)
 * para que la página vuelva a pedírselos a Steam en este mismo momento.
 */
export async function sincronizarJuego(appid: number): Promise<{ ok: boolean; wait?: number }> {
  const me = await getSessionSteamId();
  if (!me || !Number.isInteger(appid) || appid <= 0) return { ok: false };
  const wait = await claimSync(me, SYNC_COOLDOWN);
  if (wait > 0) return { ok: false, wait };
  updateTag(tags.game(me, appid));
  updateTag(tags.owned(me));
  return { ok: true };
}

/**
 * «Ya lo he puesto público»: borra todas las copias guardadas del jugador (perfil, lista de juegos y logros)
 * para que la página vuelva a leerlo todo de Steam.
 */
export async function comprobarPerfil(): Promise<{ ok: boolean; wait?: number }> {
  const me = await getSessionSteamId();
  if (!me) return { ok: false };
  const wait = await claimSync(me, SYNC_COOLDOWN);
  if (wait > 0) return { ok: false, wait };
  updateTag(tags.player(me));
  updateTag(tags.owned(me));
  updateTag(tags.allGames(me));
  return { ok: true };
}

/** Marca o desmarca logros a mano (sin XP). Se guardan en la base de datos, ligados a tu cuenta. */
export async function marcarManual(appid: number, apinames: string[], on: boolean): Promise<{ ok: boolean }> {
  const me = await getSessionSteamId();
  if (!me || !Number.isInteger(appid) || appid <= 0) return { ok: false };
  const clean = [...new Set(apinames)].filter((a) => typeof a === "string" && a.length > 0 && a.length <= 200).slice(0, 500);
  const player = await getPlayer(me).catch(() => null);
  await ensureUser(me, player?.personaname ?? me, player?.avatarfull ?? "");
  return { ok: await setManualMarks(me, appid, clean, on) };
}

/** Borra todos tus datos de FullClear y cierra la sesión (derecho de supresión del RGPD). */
export async function borrarMisDatos(): Promise<void> {
  const me = await getSessionSteamId();
  if (me) await deleteUser(me);
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/?borrado=1");
}

/**
 * «Comprobar ahora» de las misiones: vuelve a pedir a Steam la lista de juegos y los logros
 * de los juegos jugados en los últimos 3 días (no de toda la biblioteca, para no gastar consultas).
 */
export async function comprobarMisiones(): Promise<{ ok: boolean; wait?: number }> {
  const me = await getSessionSteamId();
  if (!me) return { ok: false };
  const wait = await claimSync(me, SYNC_COOLDOWN);
  if (wait > 0) return { ok: false, wait };
  updateTag(tags.owned(me));
  const games = await getOwnedGames(me).catch(() => []);
  const since = Math.floor(Date.now() / 1000) - 3 * 86400;
  for (const g of games) if ((g.rtime_last_played ?? 0) >= since) updateTag(tags.game(me, g.appid));
  return { ok: true };
}

async function ensureMe(me: string) {
  const player = await getPlayer(me).catch(() => null);
  await ensureUser(me, player?.personaname ?? me, player?.avatarfull ?? "");
}

/** Añade o quita un logro de tus destacados (máximo 6). */
export async function destacarLogro(appid: number, apiname: string, on: boolean): Promise<{ ok: boolean; full?: boolean }> {
  const me = await getSessionSteamId();
  if (!me || !Number.isInteger(appid) || appid <= 0 || !apiname || apiname.length > 200) return { ok: false };
  await ensureMe(me);
  const ok = await setFeatured(me, appid, apiname, on);
  return ok ? { ok: true } : { ok: false, full: on };
}

/** Fija o quita un juego de la parte de arriba de tu vitrina (máximo 8). */
export async function fijarJuego(appid: number, on: boolean): Promise<{ ok: boolean; full?: boolean }> {
  const me = await getSessionSteamId();
  if (!me || !Number.isInteger(appid) || appid <= 0) return { ok: false };
  await ensureMe(me);
  const ok = await setPinned(me, appid, on);
  return ok ? { ok: true } : { ok: false, full: on };
}

/** Guarda tus preferencias (aparecer en el ranking, lluvia de logros). */
export async function guardarPreferencias(prefs: { hideInRanking?: boolean; rain?: boolean }): Promise<{ ok: boolean }> {
  const me = await getSessionSteamId();
  if (!me) return { ok: false };
  await ensureMe(me);
  const clean: { hideInRanking?: boolean; rain?: boolean } = {};
  if (typeof prefs.hideInRanking === "boolean") clean.hideInRanking = prefs.hideInRanking;
  if (typeof prefs.rain === "boolean") clean.rain = prefs.rain;
  return { ok: await setPreferences(me, clean) };
}
