// Acceso a la API web de Steam, con caché de Next.js para no gastar llamadas.
// Si no hay STEAM_API_KEY, todo sale de lib/demo.ts (modo demo).

import {
  DEMO_PLAYER,
  DEMO_STEAMID,
  demoOwnedGames,
  demoPercents,
  demoPlayerAchievements,
  demoSchema,
} from "./demo";

const API = "https://api.steampowered.com";
/** Idioma de los textos de Steam: "spanish" = español de España. */
export const STEAM_LANG = "spanish";

export function isDemo(): boolean {
  return !process.env.STEAM_API_KEY;
}

export interface PlayerSummary {
  steamid: string;
  personaname: string;
  avatarfull: string;
  profileurl: string;
  /** 3 = público. Cualquier otro valor: privado o solo amigos. */
  communityvisibilitystate: number;
}

export interface OwnedGame {
  appid: number;
  name: string;
  playtime_forever: number; // minutos
  rtime_last_played?: number; // segundos unix
  has_community_visible_stats?: boolean;
}

export interface SchemaAchievement {
  name: string; // nombre interno (apiname)
  displayName: string;
  description?: string;
  icon: string;
  icongray: string;
  hidden: number;
}

export interface RawPlayerAchievement {
  apiname: string;
  achieved: number;
  unlocktime: number;
  name?: string;
  description?: string;
}

export interface Achievement {
  apiname: string;
  name: string;
  description: string;
  icon: string;
  icongray: string;
  hidden: boolean;
  achieved: boolean;
  unlocktime: number;
  percent: number | null;
}

/** Duraciones de caché (segundos). */
const CACHE = {
  player: 600,
  owned: 600,
  playerAch: 300,
  schema: 86400,
  percents: 86400,
  vanity: 86400,
};

/** Steam no responde (caído, saturado o demasiado lento). Lo recoge la página de error. */
export class SteamUnavailableError extends Error {
  constructor() {
    super("Steam no responde");
    this.name = "SteamUnavailableError";
  }
}

interface GetOptions {
  revalidate: number;
  /** Etiquetas de caché, para poder vaciarla a mano (botón «Sincronizar ahora»). */
  tags?: string[];
  /** Si es imprescindible para la página: cuando Steam no responde, lanza SteamUnavailableError. */
  critical?: boolean;
  /** Pedir a Steam sin usar ni guardar copia. */
  noStore?: boolean;
}

/** Tiempo máximo de espera de cada consulta a Steam. */
const TIMEOUT_MS = 8000;

async function steamGet<T>(path: string, params: Record<string, string>, opts: GetOptions): Promise<T | null> {
  const url = new URL(API + path);
  url.searchParams.set("key", process.env.STEAM_API_KEY ?? "");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  // Steam a veces responde 429 (demasiadas peticiones), 5xx o tarda demasiado: se reintenta un par de veces.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        ...(opts.noStore ? { cache: "no-store" as const } : { next: { revalidate: opts.revalidate, tags: opts.tags } }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.ok) return (await res.json()) as T;
      if (res.status !== 429 && res.status < 500) return null; // respuesta válida de "no hay datos"
    } catch {
      // error de red o tiempo agotado: se reintenta
    }
    await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
  }
  if (opts.critical) throw new SteamUnavailableError();
  return null;
}

/** Etiquetas de caché de un jugador. */
export const tags = {
  player: (steamid: string) => `player:${steamid}`,
  owned: (steamid: string) => `owned:${steamid}`,
  game: (steamid: string, appid: number) => `pa:${steamid}:${appid}`,
  /** Todos los juegos de un jugador a la vez. */
  allGames: (steamid: string) => `pa:${steamid}`,
};

/** Llamada sin caché que devuelve el código HTTP, para la página de diagnóstico. */
export async function steamStatus(path: string, params: Record<string, string>): Promise<{ status: number; body: unknown }> {
  const url = new URL(API + path);
  url.searchParams.set("key", process.env.STEAM_API_KEY ?? "");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  try {
    const res = await fetch(url, { cache: "no-store" });
    const text = await res.text();
    let body: unknown = text.slice(0, 300);
    try {
      body = JSON.parse(text);
    } catch {}
    return { status: res.status, body };
  } catch (e) {
    return { status: 0, body: String(e) };
  }
}

export function isSteamId64(s: string): boolean {
  return /^7656119\d{10}$/.test(s);
}

/**
 * Convierte lo que pegue el usuario (enlace de perfil, SteamID64 o nombre personalizado)
 * en un SteamID64. Devuelve null si no lo encuentra.
 */
export async function resolveSteamId(input: string): Promise<string | null> {
  const raw = input.trim();
  if (!raw) return null;
  if (isDemo()) return DEMO_STEAMID;

  const profiles = raw.match(/steamcommunity\.com\/profiles\/(\d{17})/i);
  if (profiles) return profiles[1];
  if (isSteamId64(raw)) return raw;

  const idMatch = raw.match(/steamcommunity\.com\/id\/([^/?#]+)/i);
  const vanity = idMatch ? idMatch[1] : /^[A-Za-z0-9_-]{2,32}$/.test(raw) ? raw : null;
  if (!vanity) return null;

  const data = await steamGet<{ response: { success: number; steamid?: string } }>(
    "/ISteamUser/ResolveVanityURL/v1/",
    { vanityurl: vanity },
    { revalidate: CACHE.vanity },
  );
  return data?.response?.success === 1 && data.response.steamid ? data.response.steamid : null;
}

export async function getPlayer(steamid: string): Promise<PlayerSummary | null> {
  if (isDemo()) return steamid === DEMO_STEAMID ? DEMO_PLAYER : null;
  const ask = (noStore: boolean) =>
    steamGet<{ response: { players: PlayerSummary[] } }>(
      "/ISteamUser/GetPlayerSummaries/v2/",
      { steamids: steamid },
      { revalidate: CACHE.player, tags: [tags.player(steamid)], critical: true, noStore },
    );
  const player = (await ask(false))?.response?.players?.[0] ?? null;
  // Si la copia guardada dice "privado", se pregunta de nuevo: puede que el jugador acabe de hacerlo público.
  if (player && player.communityvisibilitystate !== 3) return (await ask(true))?.response?.players?.[0] ?? player;
  return player;
}

export async function getOwnedGames(steamid: string): Promise<OwnedGame[]> {
  if (isDemo()) return demoOwnedGames();
  const ask = (noStore: boolean) =>
    steamGet<{ response: { games?: OwnedGame[] } }>(
      "/IPlayerService/GetOwnedGames/v1/",
      { steamid, include_appinfo: "1", include_played_free_games: "1" },
      { revalidate: CACHE.owned, tags: [tags.owned(steamid)], critical: true, noStore },
    );
  const games = (await ask(false))?.response?.games ?? [];
  // Una lista vacía casi siempre significa "detalles de juego privados": no se da por buena la copia guardada.
  if (games.length === 0) return (await ask(true))?.response?.games ?? [];
  return games;
}

export async function getSchema(appid: number): Promise<SchemaAchievement[] | null> {
  if (isDemo()) return demoSchema(appid);
  const data = await steamGet<{ game?: { availableGameStats?: { achievements?: SchemaAchievement[] } } }>(
    "/ISteamUserStats/GetSchemaForGame/v2/",
    { appid: String(appid), l: STEAM_LANG },
    { revalidate: CACHE.schema },
  );
  const list = data?.game?.availableGameStats?.achievements ?? null;
  return list?.map((a) => ({ ...a, icon: iconUrl(appid, a.icon), icongray: iconUrl(appid, a.icongray) })) ?? null;
}

/**
 * Steam devuelve los iconos de logros a veces como URL completa (a menudo en el dominio antiguo
 * steamcdn-a.akamaihd.net, que ya falla) y a veces solo como nombre de archivo. Aquí se normalizan.
 */
export function iconUrl(appid: number, icon: string | undefined): string {
  if (!icon) return "";
  const base = `https://cdn.akamai.steamstatic.com/steamcommunity/public/images/apps/${appid}/`;
  if (!/^https?:\/\//.test(icon)) return base + icon.replace(/^\/+/, "");
  const m = icon.match(/\/steamcommunity\/public\/images\/apps\/(\d+)\/([^/?#]+)/);
  if (m) return `https://cdn.akamai.steamstatic.com/steamcommunity/public/images/apps/${m[1]}/${m[2]}`;
  return icon.replace(/^http:/, "https:");
}

export async function getGlobalPercents(appid: number): Promise<Record<string, number>> {
  if (isDemo()) return demoPercents(appid) ?? {};
  const data = await steamGet<{ achievementpercentages?: { achievements?: { name: string; percent: number | string }[] } }>(
    "/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/",
    { gameid: String(appid) },
    { revalidate: CACHE.percents },
  );
  const out: Record<string, number> = {};
  for (const a of data?.achievementpercentages?.achievements ?? []) {
    const p = typeof a.percent === "string" ? parseFloat(a.percent) : a.percent;
    if (!Number.isNaN(p)) out[a.name] = p;
  }
  return out;
}

export async function getPlayerAchievements(steamid: string, appid: number): Promise<RawPlayerAchievement[] | null> {
  if (isDemo()) return demoPlayerAchievements(appid);
  const data = await steamGet<{ playerstats?: { success?: boolean; achievements?: RawPlayerAchievement[] } }>(
    "/ISteamUserStats/GetPlayerAchievements/v1/",
    { steamid, appid: String(appid), l: STEAM_LANG },
    { revalidate: CACHE.playerAch, tags: [tags.game(steamid, appid), tags.allGames(steamid)] },
  );
  if (!data?.playerstats?.success) return null;
  return data.playerstats.achievements ?? [];
}

/** Todos los logros de un juego para un jugador, con icono, rareza y estado. */
export async function getGameAchievements(steamid: string, appid: number): Promise<Achievement[] | null> {
  const [schema, percents, mine] = await Promise.all([
    getSchema(appid),
    getGlobalPercents(appid),
    getPlayerAchievements(steamid, appid),
  ]);
  if (!schema || schema.length === 0) return null;
  const byName = new Map((mine ?? []).map((a) => [a.apiname, a]));
  return schema.map((s) => {
    const m = byName.get(s.name);
    return {
      apiname: s.name,
      name: s.displayName || m?.name || s.name,
      description: s.description || m?.description || "",
      icon: s.icon,
      icongray: s.icongray,
      hidden: s.hidden === 1,
      achieved: m?.achieved === 1,
      unlocktime: m?.unlocktime ?? 0,
      percent: percents[s.name] ?? null,
    };
  });
}

/**
 * Posibles portadas horizontales de un juego, en orden. Muchos juegos recientes guardan la portada
 * en una ruta con un código propio; para esos, /api/portada pregunta a la tienda la dirección exacta.
 */
export function headerImages(appid: number): string[] {
  return [
    `/api/portada/${appid}`,
    `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`,
    `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`,
  ];
}

export interface AppDetails {
  name: string;
  description: string;
  header: string;
}

/** Nombre, descripción corta y portada de un juego, desde la tienda de Steam (en español). */
export async function getAppDetails(appid: number): Promise<AppDetails | null> {
  if (isDemo()) {
    const g = demoOwnedGames().find((x) => x.appid === appid);
    return g ? { name: g.name, description: "Juego de ejemplo del modo demo.", header: "" } : null;
  }
  try {
    const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&l=spanish&cc=es`, {
      next: { revalidate: 7 * 86400 },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, { success: boolean; data?: { name?: string; short_description?: string; header_image?: string } }>;
    const d = data?.[String(appid)]?.data;
    if (!d?.name) return null;
    return { name: d.name, description: (d.short_description ?? "").replace(/<[^>]+>/g, "").trim(), header: d.header_image ?? "" };
  } catch {
    return null;
  }
}
