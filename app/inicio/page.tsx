import Link from "next/link";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { recordStats } from "@/lib/snapshot";
import { getSessionSteamId } from "@/lib/session";
import { getProfile, recent, withIcons } from "@/lib/profile";
import { SteamUnavailableError } from "@/lib/steam";
import { AchIcon, Cover, TierChip, Track } from "@/components/ui";
import { LevelCard } from "@/components/LevelCard";
import { PrivateNotice } from "@/components/PrivateNotice";
import { EmptyNotice } from "@/components/EmptyNotice";
import { ago, num, pct1 } from "@/lib/format";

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
  // Guarda el resumen en la base de datos después de enviar la página (no retrasa la carga).
  after(() => recordStats(profile, true));
  const { player, totals, level, games } = profile;

  const hunting = games
    .filter((g) => !g.completed && g.unlocked > 0)
    .sort((a, b) => b.lastPlayed - a.lastPlayed)
    .slice(0, 3);
  const close = games.filter((g) => !g.completed && g.total - g.unlocked <= 3 && g.unlocked > 0).sort((a, b) => b.pct - a.pct)[0];
  const latest = await withIcons(recent(profile, 5));
  const dayAgo = Math.floor(Date.now() / 1000) - 86400;
  const recentUnlocks = profile.unlocked.filter((u) => u.unlocktime >= dayAgo);
  const recentXp = recentUnlocks.reduce((sum, u) => sum + u.xp, 0);

  return (
    <main className="page container">
      <section style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "stretch" }}>
        <div style={{ flex: "1 1 420px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 10 }}>
          <p className="lbl">{new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Madrid" })}</p>
          <h1 style={{ fontSize: 42 }}>{greeting()}, {player.personaname}.</h1>
          <p className="muted" style={{ fontSize: 16, maxWidth: 540 }}>
            {close
              ? `Estás a ${close.total - close.unlocked} ${close.total - close.unlocked === 1 ? "logro" : "logros"} de completar ${close.name} al 100 %.`
              : "Elige un juego y ve a por el siguiente logro."}
          </p>
        </div>
      </section>

      <LevelCard level={level} recentXp={recentXp} recentCount={recentUnlocks.length} />

      {profile.incomplete && (
        <p className="notice" role="status">Steam va lento ahora mismo y algunos juegos no se han podido leer. Recarga la página en un momento para completar los datos.</p>
      )}

      {profile.isPrivate ? (
        <PrivateNotice name={player.personaname} own={true} />
      ) : profile.games.length === 0 && profile.ownedCount > 0 ? (
        <EmptyNotice owned={profile.ownedCount} own={true} />
      ) : (
        <>
          <section className="stats" aria-label="Estadísticas">
            <div className="card stat"><p className="lbl">Logros verificados</p><p className="value">{num(totals.unlocked)}</p></div>
            <div className="card stat"><p className="lbl">Juegos al 100 %</p><p className="value" style={{ color: "var(--gold)" }}>{num(totals.completed)}</p></div>
            <div className="card stat"><p className="lbl">Rareza media</p><p className="value">{pct1(totals.avgRarity)}</p></div>
            <div className="card stat"><p className="lbl">Legendarios</p><p className="value" style={{ color: "#D9B25F" }}>{num(totals.byTier.legendario)}</p></div>
          </section>

          <div className="split">
            <section className="main">
              <div className="row-between">
                <h2 className="section-title">Continúa cazando</h2>
                <Link href="/biblioteca" style={{ fontSize: 14 }}>Ver biblioteca</Link>
              </div>
              {hunting.length === 0 ? (
                <p className="muted">Aún no hay juegos en progreso.</p>
              ) : (
                <div className="games">
                  {hunting.map((g) => (
                    <Link key={g.appid} href={`/juego/${g.appid}`} className="card game-card">
                      <Cover appid={g.appid} name={g.name} />
                      <div className="game-body">
                        <span className="game-name">{g.name}</span>
                        <Track pct={g.pct} />
                        <span className="muted" style={{ fontSize: 13 }}>{g.unlocked} / {g.total} logros · {g.pct} %</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              <h2 className="section-title" style={{ marginTop: 16 }}>Últimos logros</h2>
              <div className="card" style={{ padding: "4px 20px" }}>
                {latest.length === 0 && <p className="muted" style={{ padding: "16px 0" }}>Todavía no hay logros.</p>}
                {latest.map((a) => (
                  <div key={a.appid + a.apiname} style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 0", borderBottom: "1px solid var(--line)", flexWrap: "wrap" }}>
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
            </section>

            <aside className="side">
              <section className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <h2 style={{ fontSize: 20 }}>Misiones diarias</h2>
                <p className="muted" style={{ fontSize: 14 }}>
                  Llegan en la versión 0.2: «consigue 1 logro», «consigue un logro raro»… con rachas y multiplicadores de XP.
                </p>
              </section>
              <section className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <h2 style={{ fontSize: 20 }}>Cómo se calcula tu XP</h2>
                <ul className="muted" style={{ margin: 0, paddingLeft: 18, fontSize: 14, display: "flex", flexDirection: "column", gap: 4 }}>
                  <li><span style={{ color: "#9AA3B2" }}>Común</span> (más del 50 %): 10 XP</li>
                  <li><span style={{ color: "#5FB37D" }}>Poco común</span> (20–50 %): 25 XP</li>
                  <li><span style={{ color: "#5B9BE0" }}>Raro</span> (5–20 %): 60 XP</li>
                  <li><span style={{ color: "#A77BE6" }}>Épico</span> (1–5 %): 150 XP</li>
                  <li><span style={{ color: "#D9B25F" }}>Legendario</span> (menos del 1 %): 400 XP</li>
                  <li>Juego al 100 %: +25 % de su XP</li>
                </ul>
              </section>
              {profile.truncated && (
                <p className="muted" style={{ fontSize: 13 }}>Tienes muchísimos juegos: en esta versión se cuentan los 400 más jugados.</p>
              )}
            </aside>
          </div>
        </>
      )}
    </main>
  );
}
