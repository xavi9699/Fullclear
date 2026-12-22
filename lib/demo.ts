// Datos de ejemplo para el MODO DEMO (cuando no hay STEAM_API_KEY).
// Juegos y logros inventados: sirven para ver la web funcionando sin conectar con Steam.

import type { OwnedGame, PlayerSummary, RawPlayerAchievement, SchemaAchievement } from "./steam";

export const DEMO_STEAMID = "76561190000000001";

export const DEMO_PLAYER: PlayerSummary = {
  steamid: DEMO_STEAMID,
  personaname: "Jugador Demo",
  avatarfull: "",
  profileurl: "https://steamcommunity.com/",
  communityvisibilitystate: 3,
};

interface DemoGame {
  appid: number;
  name: string;
  playtimeHours: number;
  lastPlayedDaysAgo: number;
  achievements: { name: string; description: string; percent: number; hidden?: boolean }[];
  unlocked: number; // cuántos (de los más comunes a los más raros) tiene el jugador
}

const GAMES: DemoGame[] = [
  {
    appid: 990000001,
    name: "Ecos del Abismo",
    playtimeHours: 112,
    lastPlayedDaysAgo: 0,
    unlocked: 9,
    achievements: [
      { name: "Primer descenso", description: "Entra en las cavernas por primera vez.", percent: 88.4 },
      { name: "Linterna rota", description: "Encuentra la linterna del explorador.", percent: 71.2 },
      { name: "Ciudad sumergida", description: "Llega a la ciudad bajo el agua.", percent: 54.9 },
      { name: "Coleccionista", description: "Reúne 50 fragmentos de eco.", percent: 38.1 },
      { name: "Sin mapa", description: "Cruza el laberinto sin abrir el mapa.", percent: 21.7 },
      { name: "Guardián caído", description: "Derrota al Guardián de las Profundidades.", percent: 17.3 },
      { name: "Velocista", description: "Termina el juego en menos de 5 horas.", percent: 6.8 },
      { name: "El último eco", description: "Descubre el final secreto.", percent: 4.2, hidden: true },
      { name: "Panteón", description: "Supera todos los combates del panteón.", percent: 2.9 },
      { name: "Alma de acero", description: "Completa el modo Alma de acero sin morir.", percent: 0.6 },
      { name: "Todo el abismo", description: "Consigue el 112 % del mapa.", percent: 3.4 },
    ],
  },
  {
    appid: 990000002,
    name: "Neón Drift",
    playtimeHours: 46,
    lastPlayedDaysAgo: 1,
    unlocked: 6,
    achievements: [
      { name: "Primera carrera", description: "Completa tu primera carrera.", percent: 92.0 },
      { name: "Derrape perfecto", description: "Mantén un derrape durante 10 segundos.", percent: 63.5 },
      { name: "Podio", description: "Termina entre los tres primeros.", percent: 47.8 },
      { name: "Taller lleno", description: "Desbloquea 20 coches.", percent: 29.0 },
      { name: "Noche eterna", description: "Gana todas las carreras nocturnas.", percent: 12.4 },
      { name: "Sin rozar", description: "Gana una carrera sin chocar.", percent: 8.1 },
      { name: "Leyenda del asfalto", description: "Llega al rango máximo en línea.", percent: 0.9 },
      { name: "Fantasma", description: "Supera todos los récords del desarrollador.", percent: 1.7 },
    ],
  },
  {
    appid: 990000003,
    name: "La Torre Silente",
    playtimeHours: 31,
    lastPlayedDaysAgo: 12,
    unlocked: 7,
    achievements: [
      { name: "Planta baja", description: "Supera el primer piso.", percent: 81.0 },
      { name: "Bibliotecario", description: "Lee todos los libros de la biblioteca.", percent: 44.6 },
      { name: "Cima", description: "Llega a lo alto de la torre.", percent: 33.3 },
      { name: "En silencio", description: "Completa un piso sin ser detectado.", percent: 26.0 },
      { name: "Pacifista", description: "Termina el juego sin derrotar a nadie.", percent: 9.9 },
      { name: "Verdad oculta", description: "Descubre quién construyó la torre.", percent: 15.5, hidden: true },
      { name: "Maestro", description: "Termina el juego en la dificultad máxima.", percent: 4.8 },
    ],
  },
  {
    appid: 990000004,
    name: "Granja Estelar",
    playtimeHours: 204,
    lastPlayedDaysAgo: 3,
    unlocked: 5,
    achievements: [
      { name: "Primera cosecha", description: "Recoge tu primer cultivo.", percent: 95.2 },
      { name: "Vecino amable", description: "Haz amistad con 5 vecinos.", percent: 66.0 },
      { name: "Invernadero", description: "Repara el invernadero.", percent: 41.3 },
      { name: "Pescador", description: "Pesca todas las especies.", percent: 11.9 },
      { name: "Millonario", description: "Gana 1.000.000 de monedas.", percent: 7.4 },
      { name: "Constelación completa", description: "Completa el álbum de estrellas.", percent: 3.1 },
      { name: "Perfeccionista", description: "Alcanza la perfección en la granja.", percent: 0.8 },
      { name: "Gran festival", description: "Gana todos los concursos del festival.", percent: 5.6 },
      { name: "Raíces", description: "Planta 1.000 árboles.", percent: 2.2 },
    ],
  },
  {
    appid: 990000005,
    name: "Último Bastión",
    playtimeHours: 18,
    lastPlayedDaysAgo: 40,
    unlocked: 2,
    achievements: [
      { name: "Defensor", description: "Resiste la primera oleada.", percent: 77.7 },
      { name: "Muralla", description: "Construye 10 torres.", percent: 52.1 },
      { name: "Estratega", description: "Gana sin perder vidas.", percent: 18.0 },
      { name: "Imparable", description: "Supera la oleada 100.", percent: 3.9 },
      { name: "Bastión eterno", description: "Supera el modo infinito.", percent: 0.4 },
    ],
  },
  {
    appid: 990000006,
    name: "Pequeños Pasos",
    playtimeHours: 9,
    lastPlayedDaysAgo: 90,
    unlocked: 4,
    achievements: [
      { name: "Hola, mundo", description: "Empieza la aventura.", percent: 97.0 },
      { name: "Amigo fiel", description: "Adopta una mascota.", percent: 73.4 },
      { name: "Explorador", description: "Visita todas las zonas.", percent: 48.0 },
      { name: "Hasta pronto", description: "Termina la historia.", percent: 39.5 },
    ],
  },
];

const NOW = () => Math.floor(Date.now() / 1000);

export function demoOwnedGames(): OwnedGame[] {
  return GAMES.map((g) => ({
    appid: g.appid,
    name: g.name,
    playtime_forever: g.playtimeHours * 60,
    // Redondeado a la hora, para que no cambie en cada visita (igual que en Steam, solo cambia al jugar).
    rtime_last_played: Math.floor(NOW() / 3600) * 3600 - g.lastPlayedDaysAgo * 86400 - 3600,
    has_community_visible_stats: true,
  }));
}

function apiname(appid: number, i: number) {
  return `DEMO_${appid}_${i}`;
}

function find(appid: number) {
  return GAMES.find((g) => g.appid === appid) ?? null;
}

export function demoSchema(appid: number): SchemaAchievement[] | null {
  const g = find(appid);
  if (!g) return null;
  return g.achievements.map((a, i) => ({
    name: apiname(appid, i),
    displayName: a.name,
    description: a.description,
    icon: "",
    icongray: "",
    hidden: a.hidden ? 1 : 0,
  }));
}

export function demoPercents(appid: number): Record<string, number> | null {
  const g = find(appid);
  if (!g) return null;
  const out: Record<string, number> = {};
  g.achievements.forEach((a, i) => (out[apiname(appid, i)] = a.percent));
  return out;
}

export function demoPlayerAchievements(appid: number): RawPlayerAchievement[] | null {
  const g = find(appid);
  if (!g) return null;
  // El jugador tiene los `unlocked` logros más comunes.
  const order = g.achievements
    .map((a, i) => ({ i, p: a.percent }))
    .sort((a, b) => b.p - a.p)
    .map((x) => x.i);
  const owned = new Set(order.slice(0, g.unlocked));
  return g.achievements.map((a, i) => {
    const has = owned.has(i);
    const rank = order.indexOf(i);
    return {
      apiname: apiname(appid, i),
      achieved: has ? 1 : 0,
      // El logro más reciente de cada juego, 30 minutos antes de su última partida; los demás, espaciados ~14 h.
      unlocktime: has ? NOW() - (g.lastPlayedDaysAgo * 86400 + (g.unlocked - 1 - rank) * 50000 + 1800) : 0,
      name: a.name,
      description: a.description,
    };
  });
}
