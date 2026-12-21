import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { featuredFor, recordStats } from "@/lib/snapshot";
import { ActivityChart } from "@/components/ActivityChart";
import type { Metadata } from "next";
import { getProfile } from "@/lib/profile";
import { isSteamId64, resolveSteamId } from "@/lib/steam";
import { getSessionSteamId } from "@/lib/session";
import { rankFor, roman } from "@/lib/xp";
import { getUser } from "@/lib/db";
import { num, pct1 } from "@/lib/format";
import { AchIcon, TierChip } from "@/components/ui";
import { LibraryGrid } from "@/components/LibraryGrid";
import { PrivateNotice } from "@/components/PrivateNotice";
import { EmptyNotice } from "@/components/EmptyNotice";
import { ShareProfile } from "@/components/ShareProfile";
import { getPinned, hasDb } from "@/lib/db";

type Props = { params: Promise<{ id: string }> };

export const maxDuration = 60;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const row = isSteamId64(id) ? await getUser(id) : null;
  const title = row ? `${row.name} · Nivel ${row.level}` : "Perfil";
  const description = row?.stats_updated_at
    ? `${row.name} es ${rankFor(row.level).current.toLowerCase()} de nivel ${row.level} en FullClear: ${num(row.unlocked)} logros, ${num(row.completed)} juegos al 100 % y ${num(row.legendary)} legendarios. ¿Te atreves a superarle?`
    : "Mira su progreso de logros de Steam en FullClear y compáralo con el tuyo.";
  return {
    title,
    description,
    openGraph: { title: `${title} · FullClear`, description, type: "profile" },
    twitter: { card: "summary_large_image", title: `${title} · FullClear`, description },
  };
}

export default async function Perfil({ params }: Props) {
  const { id: raw } = await params;
  const id = decodeURIComponent(raw);
  if (!isSteamId64(id)) {
    const resolved = await resolveSteamId(id);
    if (!resolved) notFound();
    redirect(`/u/${resolved}`);
  }
  const [profile, me] = await Promise.all([getProfile(id), getSessionSteamId()]);
  if (!profile) notFound();
  const { player, totals, level } = profile;
  const [{ items: featured, chosen }, pinned] = await Promise.all([
    featuredFor(profile, 6),
    profile.account ? getPinned(id) : Promise.resolve([] as number[]),
  ]);
  const isMe = me === id;
  // Guarda el resumen en la base de datos después de enviar la página (no retrasa la carga).
  after(() => recordStats(profile, isMe));

  return (
    <>
      <section style={{ borderBottom: "1px solid var(--line-soft)", background: "var(--bg-2)" }}>
        <div className="container" style={{ padding: "40px", display: "flex", flexWrap: "wrap", gap: 32, alignItems: "center" }}>
          <div style={{ width: 132, height: 132, flex: "none", borderRadius: "50%", border: "2px solid var(--gold)", padding: 6, position: "relative" }}>
            {player.avatarfull ? (
              <img src={player.avatarfull} alt="" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
            ) : (
              <div style={{ width: "100%", height: "100%", borderRadius: "50%", background: "var(--line)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--display)", fontWeight: 800, fontSize: 44, color: "var(--text-strong)" }}>
                {player.personaname.slice(0, 1).toUpperCase()}
              </div>
            )}
            {level.prestige > 0 && (
              <span style={{ position: "absolute", bottom: -10, left: "50%", transform: "translateX(-50%)", background: "var(--gold)", color: "#0e1117", fontFamily: "var(--display)", fontWeight: 800, fontSize: 14, padding: "2px 12px", borderRadius: 999 }}>
                {roman(level.prestige)}
              </span>
            )}
          </div>
          <div style={{ flex: "1 1 360px", minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
            <p className="lbl" style={{ color: "var(--gold)" }}>
              {level.prestige > 0 ? `Prestigio ${roman(level.prestige)} · ` : ""}Nivel {level.level}
            </p>
            <h1 style={{ fontSize: 42, overflowWrap: "anywhere" }}>{player.personaname}</h1>
            <p className="muted" style={{ fontSize: 14 }}>{num(level.totalXp)} XP en total</p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <a className="btn" href={player.profileurl} target="_blank" rel="noopener noreferrer">Ver en Steam</a>
            {!profile.isPrivate && <ShareProfile steamid={id} own={isMe} />}
          </div>
        </div>
      </section>

      <main className="page container">
        {profile.incomplete && (
          <p className="notice" role="status">Steam va lento ahora mismo y algunos juegos no se han podido leer. Recarga la página en un momento para completar los datos.</p>
        )}
        {profile.isPrivate ? (
          <PrivateNotice name={player.personaname} own={isMe} />
      ) : profile.games.length === 0 && profile.ownedCount > 0 ? (
        <EmptyNotice owned={profile.ownedCount} own={isMe} />
        ) : (
          <>
            <section className="stats" aria-label="Estadísticas">
              <div className="card stat"><p className="lbl">Logros</p><p className="value">{num(totals.unlocked)}</p></div>
              <div className="card stat"><p className="lbl">Juegos al 100 %</p><p className="value" style={{ color: "var(--gold)" }}>{num(totals.completed)}</p></div>
              <div className="card stat"><p className="lbl">Juegos empezados</p><p className="value">{num(totals.started)}</p></div>
              <div className="card stat"><p className="lbl">Legendarios</p><p className="value" style={{ color: "#D9B25F" }}>{num(totals.byTier.legendario)}</p></div>
              <div className="card stat"><p className="lbl">Rareza media</p><p className="value">{pct1(totals.avgRarity)}</p></div>
            </section>

            {featured.length > 0 && (
              <section style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div className="row-between">
                  <h2 className="section-title">{chosen ? "Logros destacados" : "Logros más raros"}</h2>
                  {isMe && (
                    <span className="muted" style={{ fontSize: 13 }}>
                      {chosen ? "Los eliges tú con la estrella de cada logro" : "Elige los tuyos con la estrella ☆ en cada juego"}
                    </span>
                  )}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 16 }}>
                  {featured.map((a) => (
                    <Link key={a.appid + a.apiname} href={`/juego/${a.appid}?u=${id}`} className="card lift" style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 10, padding: "20px 14px" }}>
                      <AchIcon src={a.icon} percent={a.percent} size={64} />
                      <span className="strong" style={{ fontSize: 14 }}>{a.name}</span>
                      <span className="muted" style={{ fontSize: 12 }}>{a.gameName} · {pct1(a.percent)}</span>
                      <TierChip percent={a.percent} />
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <ActivityChart unlocked={profile.unlocked} />

            <section style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <h2 className="section-title">Vitrina</h2>
              <LibraryGrid games={profile.games} linkSuffix={isMe ? "" : `?u=${id}`} pinned={pinned} />
            </section>
          </>
        )}
        {isMe && hasDb() && (
          <div style={{ display: "flex", justifyContent: "flex-end", borderTop: "1px solid var(--line-soft)", paddingTop: 18 }}>
            <Link href="/ajustes" className="muted" style={{ fontSize: 13 }}>Personalizar mi perfil en Ajustes</Link>
          </div>
        )}
      </main>
    </>
  );
}
