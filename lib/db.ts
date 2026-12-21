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
