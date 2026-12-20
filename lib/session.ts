// Sesión mínima: una cookie firmada con el SteamID64 del usuario. No guardamos nada más.

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "fc_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 días

function secret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  // Si no hay SESSION_SECRET, se deriva uno de la clave de Steam (mejor configurar uno propio).
  return createHash("sha256").update("fullclear:" + (process.env.STEAM_API_KEY ?? "demo")).digest("hex");
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function makeSessionValue(steamid: string): string {
  return `${steamid}.${sign(steamid)}`;
}

export function readSessionValue(raw: string | undefined): string | null {
  if (!raw) return null;
  const dot = raw.lastIndexOf(".");
  if (dot < 0) return null;
  const id = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = sign(id);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return /^\d{17}$/.test(id) ? id : null;
}

/** SteamID64 del usuario que ha iniciado sesión, o null. */
export async function getSessionSteamId(): Promise<string | null> {
  const store = await cookies();
  return readSessionValue(store.get(SESSION_COOKIE)?.value);
}
