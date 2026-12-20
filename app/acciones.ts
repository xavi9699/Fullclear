"use server";

import { updateTag } from "next/cache";
import { getSessionSteamId } from "@/lib/session";
import { tags } from "@/lib/steam";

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
