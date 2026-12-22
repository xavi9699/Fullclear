// Diagnóstico de la conexión con Steam para el usuario que ha iniciado sesión.
// No muestra la clave de la API, solo si está configurada.

import { NextResponse } from "next/server";
import { getSessionSteamId } from "@/lib/session";
import { isDemo, steamStatus, STEAM_LANG } from "@/lib/steam";
import { countUsers, getUser, getUserGames, hasDb } from "@/lib/db";
import { steamUsage } from "@/lib/budget";

export const dynamic = "force-dynamic";

type Owned = { appid: number; name: string; playtime_forever: number; has_community_visible_stats?: boolean };

export async function GET() {
  const me = await getSessionSteamId();
  if (!me) return NextResponse.json({ error: "Inicia sesión primero." }, { status: 401 });

  const key = process.env.STEAM_API_KEY ?? "";
  const out: Record<string, unknown> = {
    modoDemo: isDemo(),
    claveConfigurada: key.length > 0,
    longitudClave: key.length,
    sessionSecretConfigurado: Boolean(process.env.SESSION_SECRET),
    baseDeDatos: {
      configurada: hasDb(),
      funciona: hasDb() ? (await countUsers()) !== null : null,
      usuariosRegistrados: hasDb() ? await countUsers() : null,
      tuResumenGuardado: hasDb() ? Boolean((await getUser(me))?.stats_updated_at) : null,
      juegosGuardados: hasDb() ? (await getUserGames(me)).size : null,
    },
  };
  const usage = await steamUsage();
  out.consultasSteamHoy = { usadas: usage.used, presupuesto: usage.budget, estado: usage.level };
  if (isDemo()) return NextResponse.json(out);

  const summary = await steamStatus("/ISteamUser/GetPlayerSummaries/v2/", { steamids: me });
  const players = (summary.body as { response?: { players?: { communityvisibilitystate?: number }[] } })?.response?.players;
  out.perfil = { http: summary.status, visibilidad: players?.[0]?.communityvisibilitystate ?? null };

  const ownedRes = await steamStatus("/IPlayerService/GetOwnedGames/v1/", {
    steamid: me, include_appinfo: "1", include_played_free_games: "1",
  });
  const games: Owned[] = (ownedRes.body as { response?: { games?: Owned[] } })?.response?.games ?? [];
  out.juegos = {
    http: ownedRes.status,
    total: games.length,
    conHoras: games.filter((g) => g.playtime_forever > 0).length,
    conEstadisticas: games.filter((g) => g.has_community_visible_stats === true).length,
    sinDatoEstadisticas: games.filter((g) => g.has_community_visible_stats === undefined).length,
  };

  const sample = [...games].sort((a, b) => b.playtime_forever - a.playtime_forever).slice(0, 4);
  out.muestraLogros = await Promise.all(
    sample.map(async (g) => {
      const r = await steamStatus("/ISteamUserStats/GetPlayerAchievements/v1/", { steamid: me, appid: String(g.appid), l: STEAM_LANG });
      const ps = (r.body as { playerstats?: { success?: boolean; error?: string; achievements?: { achieved: number }[] } })?.playerstats;
      return {
        juego: g.name,
        horas: Math.round(g.playtime_forever / 60),
        http: r.status,
        exito: ps?.success ?? null,
        error: ps?.error ?? null,
        logros: ps?.achievements?.length ?? 0,
        conseguidos: ps?.achievements?.filter((a) => a.achieved === 1).length ?? 0,
      };
    }),
  );
  return NextResponse.json(out, { headers: { "Cache-Control": "no-store" } });
}
