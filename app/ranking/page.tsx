import Link from "next/link";
import type { Metadata } from "next";
import { getSessionSteamId } from "@/lib/session";
import { getRanking, getUser, hasDb, type RankingRow, type RankingTab } from "@/lib/db";
import { dayStartUnix, madridDay } from "@/lib/time";
import { rankFor, roman, tierFor } from "@/lib/xp";
import { ago, num, pct1 } from "@/lib/format";

export const metadata: Metadata = {
  title: "Ranking",
  description: "Los mejores cazadores de logros de FullClear: ranking global por XP, ranking del mes y cazadores de logros legendarios.",
};

const TABS: { id: RankingTab; label: string; unit: string; help: string }[] = [
  { id: "mes", label: "Este mes", unit: "XP este mes", help: "XP ganada desde el día 1, con logros y misiones. Se reinicia cada mes: cualquiera puede ganarlo." },
  { id: "global", label: "Global", unit: "XP total", help: "Toda la XP acumulada. El salón de la fama de FullClear." },
  { id: "rarezas", label: "Cazadores de rarezas", unit: "legendarios", help: "Quién tiene más logros legendarios (los que tiene menos del 1 % de los jugadores)." },
];

function Avatar({ row, size }: { row: RankingRow; size: number }) {
  return row.avatar ? (
    <img src={row.avatar} alt="" width={size} height={size} style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flex: "none" }} />
  ) : (
    <span className="avatar" style={{ width: size, height: size, fontSize: size / 2.5 }}>{row.name.slice(0, 1).toUpperCase()}</span>
  );
}

function Value({ row, tab }: { row: RankingRow; tab: RankingTab }) {
  return <>{tab === "rarezas" ? num(row.value) : `${num(row.value)} XP`}</>;
}

const MEDALS = ["#E3C27C", "#C9CED8", "#C98B5C"];

export default async function RankingPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: rawTab } = await searchParams;
  const tab: RankingTab = rawTab === "global" || rawTab === "rarezas" ? rawTab : "mes";
  const info = TABS.find((t) => t.id === tab)!;
  const me = await getSessionSteamId();
  const monthStart = madridDay().slice(0, 8) + "01";
  const monthName = new Date(`${monthStart}T12:00:00Z`).toLocaleDateString("es-ES", { month: "long", timeZone: "UTC" });

  if (!hasDb()) {
    return <main className="page container"><h1 style={{ fontSize: 34 }}>Ranking</h1><p className="notice">El ranking no está disponible ahora mismo.</p></main>;
  }

  const [{ rows, total }, account] = await Promise.all([getRanking(tab, monthStart, dayStartUnix(monthStart), 20, me), me ? getUser(me) : Promise.resolve(null)]);
  const top = rows.filter((r) => r.rn <= 20);
  const podium = top.slice(0, 3);
  const rest = top.slice(3);
  const mine = me ? rows.find((r) => r.steamid === me) : undefined;
  const around = mine && mine.rn > 20 ? rows.filter((r) => r.rn > 20) : [];
  const ahead = mine && mine.rn > 1 ? rows.find((r) => r.rn === mine.rn - 1) : undefined;

  return (
    <main className="page container">
      <div className="row-between" style={{ alignItems: "flex-end" }}>
        <div>
          <p className="lbl" style={{ color: "var(--gold)" }}>{tab === "mes" ? `Ranking de ${monthName}` : "Ranking"}</p>
          <h1 style={{ fontSize: 36 }}>Los mejores cazadores</h1>
          <p className="muted" style={{ marginTop: 6, maxWidth: 620 }}>{info.help}</p>
        </div>
        <span className="muted" style={{ fontSize: 13 }}>{num(total)} {total === 1 ? "cazador" : "cazadores"} en esta clasificación</span>
      </div>

      <nav className="tabs" aria-label="Tipo de ranking">
        {TABS.map((t) => (
          <Link key={t.id} href={`/ranking?tab=${t.id}`} className="pill" aria-current={t.id === tab ? "page" : undefined}>{t.label}</Link>
        ))}
      </nav>

      {/* Tu posición */}
      {me ? (
        account?.hide_in_ranking ? (
          <p className="notice">No apareces en el ranking porque lo desactivaste. Puedes cambiarlo en <Link href="/ajustes" style={{ color: "var(--gold)" }}>Ajustes</Link>.</p>
        ) : mine ? (
          <div className="card my-rank">
            <span className="my-rank-num">#{mine.rn}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="strong">Tu posición</div>
              <div className="muted" style={{ fontSize: 14 }}>
                <Value row={mine} tab={tab} />
                {ahead ? <> · te faltan <b style={{ color: "var(--text-strong)" }}>{num(ahead.value - mine.value + 1)}{tab === "rarezas" ? " legendarios" : " XP"}</b> para adelantar a {ahead.name}</> : " · ¡vas el primero!"}
              </div>
            </div>
          </div>
        ) : (
          <p className="notice">
            {tab === "mes"
              ? "Aún no has ganado XP este mes. Completa tus misiones o consigue un logro para entrar en la clasificación."
              : "Todavía no apareces: entra en tu inicio para que se calculen tus estadísticas."}
          </p>
        )
      ) : (
        <div className="card my-rank">
          <div style={{ flex: 1 }}>
            <div className="strong">¿Dónde quedarías tú?</div>
            <div className="muted" style={{ fontSize: 14 }}>Entra con tu cuenta de Steam y descubre tu posición en segundos.</div>
          </div>
          <a className="btn btn-gold" href="/api/auth/steam">Entrar con Steam</a>
        </div>
      )}

      {top.length === 0 ? (
        <p className="muted">Todavía no hay nadie en esta clasificación. ¡Puedes ser el primero!</p>
      ) : (
        <>
          <section className="podium" aria-label="Podio">
            {podium.map((r) => {
              const isMe = r.steamid === me;
              return (
                <Link key={r.steamid} href={`/u/${r.steamid}`} className={`card podium-card p${r.rn}${isMe ? " me" : ""}`}>
                  <span className="podium-pos" style={{ background: MEDALS[r.rn - 1] }}>{r.rn}</span>
                  <span style={{ position: "relative", display: "inline-flex" }}>
                    <span className="podium-ring" style={{ borderColor: MEDALS[r.rn - 1] }}><Avatar row={r} size={r.rn === 1 ? 96 : 80} /></span>
                  </span>
                  <span className="podium-name">{r.name}</span>
                  <span className="muted" style={{ fontSize: 13 }}>
                    Nivel {r.level} · {rankFor(r.level).current}{r.prestige > 0 ? ` · Prestigio ${roman(r.prestige)}` : ""}
                  </span>
                  <span className="podium-value"><Value row={r} tab={tab} /></span>
                  {r.featured?.length > 0 && (
                    <span className="podium-feats">
                      {r.featured.slice(0, 3).map((f, i) => (
                        <span key={i} className="podium-feat" style={{ borderColor: tierFor(f.percent).color }} title={`${f.name} · ${f.gameName} · ${pct1(f.percent)}`}>
                          {f.icon ? <img src={f.icon} alt="" width={36} height={36} /> : null}
                        </span>
                      ))}
                    </span>
                  )}
                </Link>
              );
            })}
          </section>

          {rest.length > 0 && <RankTable rows={rest} tab={tab} me={me} />}

          {around.length > 0 && (
            <>
              <p className="muted" style={{ textAlign: "center", fontSize: 13 }}>· · ·</p>
              <RankTable rows={around} tab={tab} me={me} />
            </>
          )}
        </>
      )}

      <p className="muted" style={{ fontSize: 13 }}>
        Solo cuentan los logros verificados por Steam. Las estadísticas de cada jugador se actualizan cuando entra en FullClear.
        Si prefieres no aparecer, puedes desactivarlo en Ajustes.
      </p>
    </main>
  );
}

function RankTable({ rows, tab, me }: { rows: RankingRow[]; tab: RankingTab; me: string | null }) {
  return (
    <div className="card rank-list">
      {rows.map((r) => (
        <Link key={r.steamid} href={`/u/${r.steamid}`} className={`rank-row${r.steamid === me ? " me" : ""}`}>
          <span className="rank-pos">#{r.rn}</span>
          <Avatar row={r} size={40} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className="strong" style={{ display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.name}{r.steamid === me ? " (tú)" : ""}</span>
            <span className="muted" style={{ fontSize: 12 }}>
              Nivel {r.level} · {rankFor(r.level).current} · actualizado {ago(Math.floor(new Date(r.stats_updated_at).getTime() / 1000))}
            </span>
          </span>
          <span className="rank-value"><Value row={r} tab={tab} /></span>
        </Link>
      ))}
    </div>
  );
}
