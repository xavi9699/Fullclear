// Base de datos (PostgreSQL en Neon, conectada desde Vercel con la variable DATABASE_URL).
// Si no hay base de datos configurada o falla, la web sigue funcionando sin ella:
// todas las funciones de aquí devuelven un valor vacío en lugar de romper la página.

import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

let client: Sql | null = null;
let schemaReady: Promise<void> | null = null;

function url(): string | undefined {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL;
}

export function hasDb(): boolean {
  return Boolean(url());
}

function sql(): Sql {
  if (!client) {
    const u = url()!;
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(u);
    client = postgres(u, {
      ssl: local ? false : "require",
      max: Number(process.env.DB_POOL_MAX) || 3,
      idle_timeout: Number(process.env.DB_IDLE_TIMEOUT) || 20,
      connect_timeout: 8,
      prepare: false, // necesario con el «pooler» de Neon
    });
  }
  return client;
}

/** Crea las tablas la primera vez. Es seguro ejecutarlo muchas veces. */
async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const db = sql();
      await db`
        CREATE TABLE IF NOT EXISTS users (
          steamid           text PRIMARY KEY,
          name              text NOT NULL,
          avatar            text NOT NULL DEFAULT '',
          created_at        timestamptz NOT NULL DEFAULT now(),
          last_login        timestamptz NOT NULL DEFAULT now(),
          total_xp          integer NOT NULL DEFAULT 0,
          level             integer NOT NULL DEFAULT 1,
          prestige          integer NOT NULL DEFAULT 0,
          unlocked          integer NOT NULL DEFAULT 0,
          completed         integer NOT NULL DEFAULT 0,
          started           integer NOT NULL DEFAULT 0,
          legendary         integer NOT NULL DEFAULT 0,
          avg_rarity        real,
          featured          jsonb NOT NULL DEFAULT '[]'::jsonb,
          stats_updated_at  timestamptz,
          hide_in_ranking   boolean NOT NULL DEFAULT false
        )`;
      await db`CREATE INDEX IF NOT EXISTS users_total_xp_idx ON users (total_xp DESC)`;
      await db`
        CREATE TABLE IF NOT EXISTS manual_marks (
          steamid     text NOT NULL REFERENCES users (steamid) ON DELETE CASCADE,
          appid       integer NOT NULL,
          apiname     text NOT NULL,
          created_at  timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (steamid, appid, apiname)
        )`;
      // v0.2: misiones, rachas y preferencias
      await db`ALTER TABLE users ADD COLUMN IF NOT EXISTS mission_xp integer NOT NULL DEFAULT 0`;
      await db`ALTER TABLE users ADD COLUMN IF NOT EXISTS streak integer NOT NULL DEFAULT 0`;
      await db`ALTER TABLE users ADD COLUMN IF NOT EXISTS best_streak integer NOT NULL DEFAULT 0`;
      await db`ALTER TABLE users ADD COLUMN IF NOT EXISTS last_streak_day date`;
      await db`ALTER TABLE users ADD COLUMN IF NOT EXISTS rain boolean`;
      await db`ALTER TABLE users ADD COLUMN IF NOT EXISTS last_sync_at timestamptz`;
      // Eventos de XP extra en misiones (los programa el administrador)
      await db`
        CREATE TABLE IF NOT EXISTS xp_events (
          id          serial PRIMARY KEY,
          name        text NOT NULL,
          start_day   date NOT NULL,
          end_day     date NOT NULL,
          multiplier  real NOT NULL DEFAULT 2,
          created_at  timestamptz NOT NULL DEFAULT now()
        )`;
      // XP de cada día (para el ranking mensual y la gráfica de progreso)
      await db`
        CREATE TABLE IF NOT EXISTS xp_daily (
          steamid      text NOT NULL REFERENCES users (steamid) ON DELETE CASCADE,
          day          date NOT NULL,
          total_xp     integer NOT NULL,
          ach_xp       integer NOT NULL,
          mission_xp   integer NOT NULL,
          unlocked     integer NOT NULL,
          updated_at   timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (steamid, day)
        )`;
      // Misiones de cada día
      await db`
        CREATE TABLE IF NOT EXISTS mission_days (
          steamid      text NOT NULL REFERENCES users (steamid) ON DELETE CASCADE,
          day          date NOT NULL,
          missions     jsonb NOT NULL,
          completed    text[] NOT NULL DEFAULT '{}',
          xp_awarded   integer NOT NULL DEFAULT 0,
          PRIMARY KEY (steamid, day)
        )`;
      // Vitrina personalizada
      await db`
        CREATE TABLE IF NOT EXISTS featured_achievements (
          steamid    text NOT NULL REFERENCES users (steamid) ON DELETE CASCADE,
          appid      integer NOT NULL,
          apiname    text NOT NULL,
          added_at   timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (steamid, appid, apiname)
        )`;
      await db`
        CREATE TABLE IF NOT EXISTS pinned_games (
          steamid    text NOT NULL REFERENCES users (steamid) ON DELETE CASCADE,
          appid      integer NOT NULL,
          added_at   timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (steamid, appid)
        )`;
    })().catch((e) => {
      schemaReady = null; // se reintentará en la siguiente petición
      throw e;
    });
  }
  return schemaReady;
}

/** Ejecuta una consulta y, si algo falla, lo apunta en el registro y devuelve `fallback`. */
async function safe<T>(label: string, fallback: T, run: (db: Sql) => Promise<T>): Promise<T> {
  if (!hasDb()) return fallback;
  try {
    await ensureSchema();
    return await run(sql());
  } catch (e) {
    console.error(`[db] ${label}:`, e);
    return fallback;
  }
}

/* ---------- Usuarios ---------- */

export interface FeaturedAch {
  name: string;
  gameName: string;
  icon: string;
  percent: number | null;
}

export interface UserRow {
  steamid: string;
  name: string;
  avatar: string;
  created_at: Date;
  last_login: Date;
  total_xp: number;
  level: number;
  prestige: number;
  unlocked: number;
  completed: number;
  started: number;
  legendary: number;
  avg_rarity: number | null;
  featured: FeaturedAch[];
  stats_updated_at: Date | null;
  hide_in_ranking: boolean;
  mission_xp: number;
  streak: number;
  best_streak: number;
  last_streak_day: string | null;
  rain: boolean | null;
}

/** Registra (o actualiza) al usuario cuando inicia sesión con Steam. */
export function upsertUserOnLogin(steamid: string, name: string, avatar: string): Promise<boolean> {
  return safe("upsertUserOnLogin", false, async (db) => {
    await db`
      INSERT INTO users (steamid, name, avatar, last_login)
      VALUES (${steamid}, ${name}, ${avatar}, now())
      ON CONFLICT (steamid) DO UPDATE SET name = EXCLUDED.name, avatar = EXCLUDED.avatar, last_login = now()`;
    return true;
  });
}

export interface StatsSnapshot {
  name: string;
  avatar: string;
  totalXp: number;
  level: number;
  prestige: number;
  unlocked: number;
  completed: number;
  started: number;
  legendary: number;
  avgRarity: number | null;
  featured: FeaturedAch[];
}

/**
 * Guarda el resumen de estadísticas de un usuario.
 * Con `isOwner` (el propio usuario con su sesión iniciada) lo da de alta si aún no existe;
 * si no, solo actualiza a usuarios que ya se registraron en FullClear.
 */
export function saveStats(steamid: string, s: StatsSnapshot, isOwner: boolean): Promise<boolean> {
  return safe("saveStats", false, async (db) => {
    const featured = db.json(s.featured as unknown as postgres.JSONValue);
    if (isOwner) {
      await db`
        INSERT INTO users (steamid, name, avatar, total_xp, level, prestige, unlocked, completed, started, legendary,
                           avg_rarity, featured, stats_updated_at)
        VALUES (${steamid}, ${s.name}, ${s.avatar}, ${s.totalXp}, ${s.level}, ${s.prestige}, ${s.unlocked}, ${s.completed},
                ${s.started}, ${s.legendary}, ${s.avgRarity}, ${featured}, now())
        ON CONFLICT (steamid) DO UPDATE SET
          name = EXCLUDED.name, avatar = EXCLUDED.avatar, total_xp = EXCLUDED.total_xp, level = EXCLUDED.level,
          prestige = EXCLUDED.prestige, unlocked = EXCLUDED.unlocked, completed = EXCLUDED.completed,
          started = EXCLUDED.started, legendary = EXCLUDED.legendary, avg_rarity = EXCLUDED.avg_rarity,
          featured = EXCLUDED.featured, stats_updated_at = now()`;
      return true;
    }
    const res = await db`
      UPDATE users SET
        name = ${s.name}, avatar = ${s.avatar}, total_xp = ${s.totalXp}, level = ${s.level}, prestige = ${s.prestige},
        unlocked = ${s.unlocked}, completed = ${s.completed}, started = ${s.started}, legendary = ${s.legendary},
        avg_rarity = ${s.avgRarity}, featured = ${featured}, stats_updated_at = now()
      WHERE steamid = ${steamid}`;
    return res.count > 0;
  });
}

/** Da de alta al usuario si no existe (sesiones iniciadas antes de que hubiera base de datos). */
export function ensureUser(steamid: string, name: string, avatar: string): Promise<boolean> {
  return safe("ensureUser", false, async (db) => {
    await db`INSERT INTO users (steamid, name, avatar) VALUES (${steamid}, ${name}, ${avatar}) ON CONFLICT (steamid) DO NOTHING`;
    return true;
  });
}

export function getUser(steamid: string): Promise<UserRow | null> {
  return safe("getUser", null, async (db) => {
    const rows = await db<UserRow[]>`SELECT * FROM users WHERE steamid = ${steamid}`;
    return rows[0] ?? null;
  });
}

export function countUsers(): Promise<number | null> {
  return safe("countUsers", null, async (db) => {
    const rows = await db<{ n: number }[]>`SELECT count(*)::int AS n FROM users`;
    return rows[0]?.n ?? 0;
  });
}

/** Borra al usuario y todo lo suyo (derecho de supresión del RGPD). */
export function deleteUser(steamid: string): Promise<boolean> {
  return safe("deleteUser", false, async (db) => {
    await db`DELETE FROM users WHERE steamid = ${steamid}`;
    return true;
  });
}

/* ---------- Logros marcados a mano ---------- */

export function getManualMarks(steamid: string, appid: number): Promise<string[]> {
  return safe("getManualMarks", [] as string[], async (db) => {
    const rows = await db<{ apiname: string }[]>`
      SELECT apiname FROM manual_marks WHERE steamid = ${steamid} AND appid = ${appid}`;
    return rows.map((r) => r.apiname);
  });
}

export function setManualMarks(steamid: string, appid: number, apinames: string[], on: boolean): Promise<boolean> {
  return safe("setManualMarks", false, async (db) => {
    if (apinames.length === 0) return true;
    if (on) {
      const rows = apinames.map((apiname) => ({ steamid, appid, apiname }));
      await db`INSERT INTO manual_marks ${db(rows, "steamid", "appid", "apiname")} ON CONFLICT DO NOTHING`;
    } else {
      await db`DELETE FROM manual_marks WHERE steamid = ${steamid} AND appid = ${appid} AND apiname IN ${db(apinames)}`;
    }
    return true;
  });
}

/* ---------- XP diaria ---------- */

export function recordDailyXp(steamid: string, day: string, achXp: number, missionXp: number, unlocked: number): Promise<boolean> {
  return safe("recordDailyXp", false, async (db) => {
    await db`
      INSERT INTO xp_daily (steamid, day, total_xp, ach_xp, mission_xp, unlocked)
      VALUES (${steamid}, ${day}, ${achXp + missionXp}, ${achXp}, ${missionXp}, ${unlocked})
      ON CONFLICT (steamid, day) DO UPDATE SET
        total_xp = EXCLUDED.total_xp, ach_xp = EXCLUDED.ach_xp, mission_xp = EXCLUDED.mission_xp,
        unlocked = EXCLUDED.unlocked, updated_at = now()`;
    return true;
  });
}

/* ---------- Misiones ---------- */

export interface MissionDayRow {
  missions: unknown;
  completed: string[];
  xp_awarded: number;
}

/** Devuelve las misiones del día; si aún no existen, guarda las que se le pasan. */
export function getOrCreateMissionDay(steamid: string, day: string, missions: unknown): Promise<MissionDayRow | null> {
  return safe("getOrCreateMissionDay", null, async (db) => {
    await db`
      INSERT INTO mission_days (steamid, day, missions)
      VALUES (${steamid}, ${day}, ${db.json(missions as postgres.JSONValue)})
      ON CONFLICT (steamid, day) DO NOTHING`;
    const rows = await db<MissionDayRow[]>`SELECT missions, completed, xp_awarded FROM mission_days WHERE steamid = ${steamid} AND day = ${day}`;
    return rows[0] ?? null;
  });
}

export interface AwardResult {
  awarded: boolean;
  streak: number;
}

/**
 * Da la recompensa de una misión una sola vez (aunque lleguen dos peticiones a la vez).
 * Si con ella se completan las tres del día, actualiza la racha.
 */
export function awardMission(steamid: string, day: string, missionId: string, xp: number, totalMissions: number): Promise<AwardResult> {
  return safe("awardMission", { awarded: false, streak: 0 }, (db) =>
    db.begin(async (tx) => {
      const upd = await tx<{ completed: string[] }[]>`
        UPDATE mission_days
        SET completed = array_append(completed, ${missionId}), xp_awarded = xp_awarded + ${xp}
        WHERE steamid = ${steamid} AND day = ${day} AND NOT (${missionId} = ANY(completed))
        RETURNING completed`;
      if (upd.length === 0) return { awarded: false, streak: 0 };
      await tx`UPDATE users SET mission_xp = mission_xp + ${xp} WHERE steamid = ${steamid}`;
      let streak = 0;
      if (upd[0].completed.length >= totalMissions) {
        const rows = await tx<{ streak: number }[]>`
          UPDATE users SET
            streak = CASE WHEN last_streak_day = (${day}::date - 1) THEN streak + 1
                          WHEN last_streak_day = ${day}::date THEN streak
                          ELSE 1 END,
            last_streak_day = ${day}::date
          WHERE steamid = ${steamid}
          RETURNING streak`;
        streak = rows[0]?.streak ?? 0;
        await tx`UPDATE users SET best_streak = GREATEST(best_streak, streak) WHERE steamid = ${steamid}`;
      }
      return { awarded: true, streak };
    }) as Promise<AwardResult>,
  );
}

/* ---------- Vitrina personalizada ---------- */

export const MAX_FEATURED = 6;
export const MAX_PINNED = 8;

export function getFeatured(steamid: string): Promise<{ appid: number; apiname: string }[]> {
  return safe("getFeatured", [] as { appid: number; apiname: string }[], (db) =>
    db<{ appid: number; apiname: string }[]>`
      SELECT appid, apiname FROM featured_achievements WHERE steamid = ${steamid} ORDER BY added_at`.then((r) => [...r]),
  );
}

/** Añade o quita un logro destacado. Devuelve false si ya hay el máximo. */
export function setFeatured(steamid: string, appid: number, apiname: string, on: boolean): Promise<boolean> {
  return safe("setFeatured", false, async (db) => {
    if (!on) {
      await db`DELETE FROM featured_achievements WHERE steamid = ${steamid} AND appid = ${appid} AND apiname = ${apiname}`;
      return true;
    }
    const [{ n }] = await db<{ n: number }[]>`SELECT count(*)::int AS n FROM featured_achievements WHERE steamid = ${steamid}`;
    if (n >= MAX_FEATURED) return false;
    await db`INSERT INTO featured_achievements (steamid, appid, apiname) VALUES (${steamid}, ${appid}, ${apiname}) ON CONFLICT DO NOTHING`;
    return true;
  });
}

export function getPinned(steamid: string): Promise<number[]> {
  return safe("getPinned", [] as number[], (db) =>
    db<{ appid: number }[]>`SELECT appid FROM pinned_games WHERE steamid = ${steamid} ORDER BY added_at`.then((r) => r.map((x) => x.appid)),
  );
}

export function setPinned(steamid: string, appid: number, on: boolean): Promise<boolean> {
  return safe("setPinned", false, async (db) => {
    if (!on) {
      await db`DELETE FROM pinned_games WHERE steamid = ${steamid} AND appid = ${appid}`;
      return true;
    }
    const [{ n }] = await db<{ n: number }[]>`SELECT count(*)::int AS n FROM pinned_games WHERE steamid = ${steamid}`;
    if (n >= MAX_PINNED) return false;
    await db`INSERT INTO pinned_games (steamid, appid) VALUES (${steamid}, ${appid}) ON CONFLICT DO NOTHING`;
    return true;
  });
}

/* ---------- Preferencias ---------- */

export function setPreferences(steamid: string, prefs: { hideInRanking?: boolean; rain?: boolean }): Promise<boolean> {
  return safe("setPreferences", false, async (db) => {
    if (prefs.hideInRanking !== undefined) await db`UPDATE users SET hide_in_ranking = ${prefs.hideInRanking} WHERE steamid = ${steamid}`;
    if (prefs.rain !== undefined) await db`UPDATE users SET rain = ${prefs.rain} WHERE steamid = ${steamid}`;
    return true;
  });
}

/* ---------- Espera entre sincronizaciones ---------- */

const memorySync = new Map<string, number>();

/**
 * Permite una sincronización con Steam por usuario cada `seconds` segundos.
 * Devuelve 0 si se puede sincronizar ya, o los segundos que faltan.
 */
export async function claimSync(steamid: string, seconds: number): Promise<number> {
  const fromMemory = () => {
    const last = memorySync.get(steamid) ?? 0;
    const wait = Math.ceil(seconds - (Date.now() - last) / 1000);
    if (wait > 0) return wait;
    memorySync.set(steamid, Date.now());
    return 0;
  };
  if (!hasDb()) return fromMemory();
  const result = await safe<number | null>("claimSync", null, async (db) => {
    const ok = await db`
      UPDATE users SET last_sync_at = now()
      WHERE steamid = ${steamid} AND (last_sync_at IS NULL OR last_sync_at < now() - make_interval(secs => ${seconds}))
      RETURNING 1`;
    if (ok.length > 0) return 0;
    const rows = await db<{ wait: number }[]>`
      SELECT GREATEST(1, CEIL(${seconds} - EXTRACT(EPOCH FROM (now() - last_sync_at))))::int AS wait
      FROM users WHERE steamid = ${steamid}`;
    return rows[0]?.wait ?? null;
  });
  // Si el usuario no está en la base de datos o esta falla, se usa la memoria del servidor.
  return result ?? fromMemory();
}

/* ---------- Eventos de XP ---------- */

export interface XpEvent {
  id: number;
  name: string;
  start_day: string;
  end_day: string;
  multiplier: number;
}

const dayStr = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));
const toEvent = (r: XpEvent): XpEvent => ({ ...r, start_day: dayStr(r.start_day), end_day: dayStr(r.end_day), multiplier: Number(r.multiplier) });

/** Evento activo en un día (si se solapan varios, el de mayor multiplicador). */
export function getActiveEvent(day: string): Promise<XpEvent | null> {
  return safe("getActiveEvent", null, async (db) => {
    const rows = await db<XpEvent[]>`
      SELECT id, name, start_day, end_day, multiplier FROM xp_events
      WHERE start_day <= ${day}::date AND end_day >= ${day}::date
      ORDER BY multiplier DESC, start_day LIMIT 1`;
    return rows[0] ? toEvent(rows[0]) : null;
  });
}

/** Próximo evento que empieza en los próximos `days` días (sin contar el activo). */
export function getUpcomingEvent(day: string, days: number): Promise<XpEvent | null> {
  return safe("getUpcomingEvent", null, async (db) => {
    const rows = await db<XpEvent[]>`
      SELECT id, name, start_day, end_day, multiplier FROM xp_events
      WHERE start_day > ${day}::date AND start_day <= ${day}::date + ${days}::int
      ORDER BY start_day LIMIT 1`;
    return rows[0] ? toEvent(rows[0]) : null;
  });
}

export function listEvents(): Promise<XpEvent[]> {
  return safe("listEvents", [] as XpEvent[], async (db) => {
    const rows = await db<XpEvent[]>`SELECT id, name, start_day, end_day, multiplier FROM xp_events ORDER BY start_day DESC LIMIT 50`;
    return rows.map(toEvent);
  });
}

export function createEvent(name: string, startDay: string, endDay: string, multiplier: number): Promise<boolean> {
  return safe("createEvent", false, async (db) => {
    await db`INSERT INTO xp_events (name, start_day, end_day, multiplier) VALUES (${name}, ${startDay}, ${endDay}, ${multiplier})`;
    return true;
  });
}

export function deleteEvent(id: number): Promise<boolean> {
  return safe("deleteEvent", false, async (db) => {
    await db`DELETE FROM xp_events WHERE id = ${id}`;
    return true;
  });
}
