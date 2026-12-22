"use server";

import { updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionSteamId, SESSION_COOKIE } from "@/lib/session";
import { getPlayer, tags } from "@/lib/steam";
import { addFeedback, claimSync, createEvent, deleteEvent, deleteUser, ensureUser, recentFeedbackCount, setFeatured, setFeedbackDone, setManualMarks, setPinned, setPreferences, staleUserGames } from "@/lib/db";
import { headers } from "next/headers";
import { isAdmin } from "@/lib/admin";
import { revalidatePath } from "next/cache";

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
  await staleUserGames(me, appid);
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
  await staleUserGames(me);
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
  // Si sigues jugando, Steam no cambia la fecha de «última partida» hasta que cierras el juego:
  // por eso los juegos de estos días se vuelven a leer enteros, aunque esa fecha no haya cambiado.
  const recent = games.filter((g) => (g.rtime_last_played ?? 0) >= since);
  for (const g of recent) {
    updateTag(tags.game(me, g.appid));
    await staleUserGames(me, g.appid);
  }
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

/* ---------- Administración: eventos de XP ---------- */

const MULTIPLIERS = [1.5, 2, 3];

/** Crea un evento de XP (solo administradores). */
export async function crearEvento(_prev: { error?: string; ok?: boolean } | null, form: FormData): Promise<{ error?: string; ok?: boolean }> {
  const me = await getSessionSteamId();
  if (!isAdmin(me)) return { error: "No tienes permiso." };
  const name = String(form.get("name") ?? "").trim();
  const start = String(form.get("start") ?? "");
  const end = String(form.get("end") ?? "");
  const multiplier = Number(form.get("multiplier"));
  if (name.length < 3 || name.length > 60) return { error: "El nombre debe tener entre 3 y 60 caracteres." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return { error: "Las fechas no son válidas." };
  if (end < start) return { error: "La fecha de fin no puede ser anterior a la de inicio." };
  const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
  if (days > 14) return { error: "Un evento puede durar como mucho 14 días." };
  if (!MULTIPLIERS.includes(multiplier)) return { error: "Multiplicador no válido." };
  const ok = await createEvent(name, start, end, multiplier);
  revalidatePath("/admin/eventos");
  return ok ? { ok: true } : { error: "No se ha podido guardar." };
}

/** Borra un evento de XP (solo administradores). */
export async function borrarEvento(id: number): Promise<{ ok: boolean }> {
  const me = await getSessionSteamId();
  if (!isAdmin(me) || !Number.isInteger(id)) return { ok: false };
  const ok = await deleteEvent(id);
  revalidatePath("/admin/eventos");
  return { ok };
}

/* ---------- Sugerencias y fallos ---------- */

const anonFeedback = new Map<string, number[]>();

/** Envía una sugerencia o un fallo. Cualquiera puede enviar; hay un límite por hora para frenar el spam. */
export async function enviarSugerencia(
  _prev: { ok?: boolean; error?: string } | null,
  form: FormData,
): Promise<{ ok?: boolean; error?: string }> {
  if (String(form.get("website") ?? "") !== "") return { ok: true }; // campo trampa: solo lo rellenan los robots
  const kind = String(form.get("kind") ?? "");
  const message = String(form.get("message") ?? "").trim();
  const page = String(form.get("page") ?? "").slice(0, 200) || null;
  if (!["sugerencia", "fallo", "otro"].includes(kind)) return { error: "Elige el tipo de mensaje." };
  if (message.length < 5) return { error: "Escribe un poco más, por favor." };
  if (message.length > 2000) return { error: "El mensaje es demasiado largo (máximo 2.000 caracteres)." };

  const me = await getSessionSteamId();
  if (me) {
    if ((await recentFeedbackCount(me)) >= 5) return { error: "Has enviado varios mensajes seguidos. Prueba dentro de un rato." };
  } else {
    const h = await headers();
    const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "desconocida";
    const times = (anonFeedback.get(ip) ?? []).filter((t) => Date.now() - t < 3600000);
    if (times.length >= 3) return { error: "Has enviado varios mensajes seguidos. Prueba dentro de un rato." };
    anonFeedback.set(ip, [...times, Date.now()]);
  }
  const ok = await addFeedback(me, kind, message, page);
  return ok ? { ok: true } : { error: "No se ha podido enviar. Inténtalo más tarde." };
}

/** Marca una sugerencia como atendida (solo administradores). */
export async function marcarSugerencia(id: number, done: boolean): Promise<{ ok: boolean }> {
  const me = await getSessionSteamId();
  if (!isAdmin(me) || !Number.isInteger(id)) return { ok: false };
  const ok = await setFeedbackDone(id, done);
  revalidatePath("/admin/sugerencias");
  return { ok };
}
