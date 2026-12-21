"use server";

import { updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionSteamId, SESSION_COOKIE } from "@/lib/session";
import { getPlayer, tags } from "@/lib/steam";
import { deleteUser, ensureUser, setManualMarks } from "@/lib/db";

/**
 * «Sincronizar ahora»: borra la copia guardada de los logros de un juego (y de la lista de juegos)
 * para que la página vuelva a pedírselos a Steam en este mismo momento.
 */
export async function sincronizarJuego(appid: number): Promise<{ ok: boolean }> {
  const me = await getSessionSteamId();
  if (!me || !Number.isInteger(appid) || appid <= 0) return { ok: false };
  updateTag(tags.game(me, appid));
  updateTag(tags.owned(me));
  return { ok: true };
}

/**
 * «Ya lo he puesto público»: borra todas las copias guardadas del jugador (perfil, lista de juegos y logros)
 * para que la página vuelva a leerlo todo de Steam.
 */
export async function comprobarPerfil(): Promise<{ ok: boolean }> {
  const me = await getSessionSteamId();
  if (!me) return { ok: false };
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
