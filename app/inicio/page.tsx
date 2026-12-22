import Link from "next/link";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { recordStats } from "@/lib/snapshot";
import { getSessionSteamId } from "@/lib/session";
import { getProfile, recent, withIcons } from "@/lib/profile";
import { syncMissions } from "@/lib/missions";
import { ensureUser, getUpcomingEvent, getUser, hasDb } from "@/lib/db";
import { madridDay } from "@/lib/time";
import { EventBanner } from "@/components/EventBanner";
import { levelFromXp } from "@/lib/xp";
import { MissionsCard } from "@/components/MissionsCard";
import { SteamUnavailableError } from "@/lib/steam";
import { AchIcon, Cover, TierChip, Track } from "@/components/ui";
import { LevelCard } from "@/components/LevelCard";
import { PrivateNotice } from "@/components/PrivateNotice";
import { EmptyNotice } from "@/components/EmptyNotice";
import { ProfileNotices } from "@/components/ProfileNotices";
import { DiscordCard } from "@/components/DiscordCard";
import { ago, pct1 } from "@/lib/format";

export const metadata = { title: "Inicio" };
export const maxDuration = 60;

function greeting() {
  const h = Number(new Intl.DateTimeFormat("es-ES", { hour: "numeric", hour12: false, timeZone: "Europe/Madrid" }).format(new Date()));
  if (h >= 6 && h < 14) return "Buenos días";
  if (h >= 14 && h < 21) return "Buenas tardes";
  return "Buenas noches";
}

export default async function Inicio() {
  const me = await getSessionSteamId();
  if (!me) redirect("/");
  const profile = await getProfile(me);
  if (!profile) throw new SteamUnavailableError();
  const { player, games } = profile;
  const readable = !profile.isPrivate && games.length > 0;

  // Misiones del día. Las sesiones iniciadas antes de existir la base de datos se dan de alta aquí.
  let account = profile.account;
  if (readable && hasDb() && !account) {
    await ensureUser(me, player.personaname, player.avatarfull);
    account = await getUser(me);
  }
  const missions = readable ? await syncMissions(profile, account) : null;
  // Aviso de un evento de XP que empieza en los próximos 7 días.
  const upcoming = missions && !missions.event ? await getUpcomingEvent(madridDay(), 7) : null;
  const awarded = missions?.newlyAwarded ?? 0;
  const level = awarded > 0 ? levelFromXp(profile.level.totalXp + awarded) : profile.level;

  // Guarda el resumen y la XP del día después de enviar la página (no retrasa la carga).
  after(() => recordStats(profile, true, awarded));

  // «Tus próximos objetivos»: primero los que están a 1–3 logros del 100 %, luego los que estás jugando.
  const almost = games
    .filter((g) => !g.completed && g.unlocked > 0 && g.total - g.unlocked <= 3)
    .sort((a, b) => a.total - a.unlocked - (b.total - b.unlocked) || b.lastPlayed - a.lastPlayed);
  const playing = games
    .filter((g) => !g.completed && g.unlocked > 0 && g.total - g.unlocked > 3)
    .sort((a, b) => b.lastPlayed - a.lastPlayed);
  const goals = [...almost, ...playing].slice(0, 4);
  const close = almost[0];
  const latest = await withIcons(recent(profile, 3));
  const dayAgo = Math.floor(Date.now() / 1000) - 86400;
  const recentUnlocks = profile.unlocked.filter((u) => u.unlocktime >= dayAgo);
  const missionXpToday = missions?.missions.filter((m) => m.done).reduce((s, m) => s + m.reward, 0) ?? 0;
  const recentXp = recentUnlocks.reduce((sum, u) => sum + u.xp, 0) + (missions?.persistent ? missionXpToday : 0);

  return (
    <main className="page container">
      <header className="greeting">
        <h1>
          {greeting()}, {player.personaname}.
        </h1>
        <p className="muted">
          {new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Madrid" })}
          {close
            ? ` · Estás a ${close.total - close.unlocked} ${close.total - close.unlocked === 1 ? "logro" : "logros"} de completar ${close.name}.`
            : ""}
        </p>
      </header>

      <LevelCard level={level} recentXp={recentXp} recentCount={recentUnlocks.length} />

      {upcoming && <EventBanner event={upcoming} upcoming />}
      {missions && <MissionsCard view={missions} />}

      <ProfileNotices profile={profile} own={true} />

      {profile.isPrivate ? (
        <PrivateNotice name={player.personaname} own={true} />
      ) : profile.games.length === 0 && profile.pending > 0 ? null : profile.games.length === 0 && profile.ownedCount > 0 ? (
        <EmptyNotice owned={profile.ownedCount} own={true} />
      ) : (
        <>
          <section className="home-block">
            <div className="row-between">
              <h2 className="section-title">Tus próximos objetivos</h2>
              <Link href="/biblioteca" style={{ fontSize: 14 }}>Ver biblioteca</Link>
            </div>
            {goals.length === 0 ? (
              <p className="muted">Aún no hay juegos en progreso. Entra en tu biblioteca y elige uno.</p>
            ) : (
              <div className="games goals">
                {goals.map((g) => {
                  const left = g.total - g.unlocked;
                  const near = left <= 3;
                  return (
                    <Link key={g.appid} href={`/juego/${g.appid}`} className={`card game-card${near ? " almost" : ""}`}>
                      <Cover appid={g.appid} name={g.name} />
                      <div className="game-body">
                        <span className="game-name">{g.name}</span>
                        <Track pct={g.pct} />
                        {near ? (
                          <span style={{ fontSize: 13, color: "var(--gold)", fontWeight: 600 }}>
                            {left === 1 ? "¡Te falta 1 logro!" : `Te faltan ${left} logros`}
                          </span>
                        ) : (
                          <span className="muted" style={{ fontSize: 13 }}>{g.unlocked} / {g.total} logros · {g.pct} %</span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section className="home-block">
            <div className="row-between">
              <h2 className="section-title">Últimos logros</h2>
              <Link href={`/u/${me}`} style={{ fontSize: 14 }}>Ver toda tu actividad</Link>
            </div>
            <div className="card" style={{ padding: "4px 20px" }}>
              {latest.length === 0 && <p className="muted" style={{ padding: "16px 0" }}>Todavía no hay logros.</p>}
              {latest.map((a, i) => (
                <div key={a.appid + a.apiname} style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 0", borderBottom: i === latest.length - 1 ? 0 : "1px solid var(--line)", flexWrap: "wrap" }}>
                  <AchIcon src={a.icon} percent={a.percent} size={44} />
                  <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                    <div className="strong">{a.name}</div>
                    <div className="muted" style={{ fontSize: 13 }}>
                      <Link href={`/juego/${a.appid}`}>{a.gameName}</Link> · {ago(a.unlocktime)} · {pct1(a.percent)} de jugadores
                    </div>
                  </div>
                  <TierChip percent={a.percent} />
                  <span className="strong" style={{ width: 72, textAlign: "right" }}>+{a.xp} XP</span>
                </div>
              ))}
            </div>
            {profile.truncated && (
              <p className="muted" style={{ fontSize: 13 }}>Tienes muchísimos juegos: en esta versión se cuentan los 400 más jugados.</p>
            )}
          </section>
        </>
      )}

      <DiscordCard compact />
    </main>
  );
}
