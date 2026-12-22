import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSessionSteamId } from "@/lib/session";
import { getAppDetails, getGameAchievements, getOwnedGames, getPlayer } from "@/lib/steam";
import { PublicGame } from "@/components/PublicGame";
import { COMPLETION_BONUS, TIERS, TIER_ORDER, tierFor } from "@/lib/xp";
import { AchievementList } from "@/components/AchievementList";
import { SyncButton } from "@/components/SyncButton";
import { getFeatured, getManualMarks, getPinned, hasDb } from "@/lib/db";
import { PinButton } from "@/components/PinButton";
import { AchIcon, Cover, TierChip, Track } from "@/components/ui";
import { hours, num } from "@/lib/format";

type Props = { params: Promise<{ appid: string }>; searchParams: Promise<{ u?: string }> };

async function context({ params, searchParams }: Props) {
  const { appid } = await params;
  const { u } = await searchParams;
  const id = Number(appid);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const me = await getSessionSteamId();
  const who = u && /^\d{17}$/.test(u) ? u : me;
  return { id, me, who };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { id, who } = await context(props);
  if (!who) {
    const d = await getAppDetails(id);
    const name = d?.name ?? "Juego";
    const description = `Lista completa de los logros de ${name} en español: cuántos jugadores tiene cada uno, su rareza y cómo seguir tu progreso hasta el 100 %.`;
    return {
      title: `Logros de ${name}: lista completa y rareza`,
      description,
      alternates: { canonical: `/juego/${id}` },
      openGraph: { title: `Logros de ${name} · FullClear`, description, images: d?.header ? [d.header] : undefined },
    };
  }
  const game = (await getOwnedGames(who)).find((g) => g.appid === id);
  return { title: game?.name ?? "Juego", robots: { index: false } };
}

export const maxDuration = 60;

export default async function Juego(props: Props) {
  const { id, me, who } = await context(props);
  if (!who) return <PublicGame id={id} />;

  const [achievements, owned, player] = await Promise.all([getGameAchievements(who, id), getOwnedGames(who), getPlayer(who)]);
  const game = owned.find((g) => g.appid === id);
  const name = game?.name ?? `Juego ${id}`;
  const isOwner = who === me;
  const serverMarks = hasDb() && isOwner ? await getManualMarks(who, id) : hasDb() ? [] : null;
  const [featuredAll, pinned] = hasDb() && isOwner ? await Promise.all([getFeatured(who), getPinned(who)]) : [[], []];
  const featuredHere = hasDb() && isOwner ? featuredAll.filter((f) => f.appid === id).map((f) => f.apiname) : null;

  if (!achievements) {
    return (
      <main className="page container">
        <div className="card" style={{ maxWidth: 640 }}>
          <h1 style={{ fontSize: 26 }}>{name}</h1>
          <p className="muted" style={{ marginTop: 10 }}>Este juego no tiene logros en Steam, o el perfil no permite verlos.</p>
        </div>
      </main>
    );
  }

  const got = achievements.filter((a) => a.achieved);
  const pct = Math.floor((got.length / achievements.length) * 100);
  const xpGot = got.reduce((s, a) => s + tierFor(a.percent).xp, 0);
  const xpAll = achievements.reduce((s, a) => s + tierFor(a.percent).xp, 0);
  const done = got.length === achievements.length;
  const bonus = Math.round(xpAll * COMPLETION_BONUS);

  // Siguientes logros recomendados: los pendientes que más jugadores tienen (los más asequibles).
  const recommended = achievements
    .filter((a) => !a.achieved)
    .sort((a, b) => (b.percent ?? 0) - (a.percent ?? 0))
    .slice(0, 3);

  const breakdown = TIER_ORDER.map((k) => {
    const all = achievements.filter((a) => tierFor(a.percent).key === k);
    return { tier: TIERS[k], total: all.length, got: all.filter((a) => a.achieved).length };
  }).filter((b) => b.total > 0);

  return (
    <main className="page container" style={{ gap: 28 }}>
      <p className="muted" style={{ fontSize: 13 }}>
        {isOwner ? <Link href="/biblioteca">Biblioteca</Link> : <Link href={`/u/${who}`}>{player?.personaname ?? "Perfil"}</Link>} / {name}
      </p>

      <section className="card" style={{ padding: 0, overflow: "hidden", display: "flex", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 360px", minWidth: 0 }}><Cover appid={id} name={name} done={done} /></div>
        <div style={{ flex: "2 1 480px", padding: 28, display: "flex", flexDirection: "column", gap: 16, justifyContent: "center" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ fontSize: 36 }}>{name}</h1>
              <p className="muted" style={{ fontSize: 14, marginTop: 6 }}>
                {!isOwner && player ? `Progreso de ${player.personaname} · ` : ""}
                {game ? `${hours(game.playtime_forever)} jugadas` : ""}
              </p>
            </div>
            {isOwner && (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-start" }}>
                {hasDb() && <PinButton appid={id} initial={pinned.includes(id)} />}
                <SyncButton appid={id} />
              </div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div className="row-between" style={{ fontSize: 14 }}>
              <span className="strong">{got.length} de {achievements.length} logros</span>
              <span style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: 20, color: "var(--gold)" }}>{pct} %</span>
            </div>
            <div className="track" style={{ height: 8 }}><div style={{ width: `${pct}%` }} /></div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 24, fontSize: 13 }} className="muted">
            <span><b className="strong">{num(done ? xpGot + bonus : xpGot)} XP</b> obtenida</span>
            <span>{done ? <b style={{ color: "var(--gold)" }}>Completado · bonus de +{num(bonus)} XP incluido</b> : <><b className="strong">+{num(bonus)} XP</b> extra al completarlo</>}</span>
            <span>{isOwner ? "Se actualiza sola cada 5 minutos, o al momento con «Sincronizar ahora»" : "Datos de Steam · se actualizan cada pocos minutos"}</span>
          </div>
        </div>
      </section>

      <div className="split">
        <section className="main">
          {recommended.length > 0 && (
            <section className="card recommend" aria-label="Siguientes logros recomendados">
              <div className="row-between">
                <h2 style={{ fontSize: 19 }}>{isOwner ? "A por el siguiente" : "Siguientes logros más asequibles"}</h2>
                <span className="muted" style={{ fontSize: 12 }}>Los pendientes que más jugadores tienen</span>
              </div>
              {recommended.map((a) => {
                const secret = a.hidden;
                return (
                  <div key={a.apiname} className="rec-row">
                    <AchIcon src={a.icongray || a.icon} percent={a.percent} size={44} />
                    <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                      <div className="strong">{secret ? "Logro secreto" : a.name}</div>
                      <div className="muted" style={{ fontSize: 13 }}>
                        {secret ? "Descripción oculta para evitar spoilers" : a.description || "Sin descripción."}
                      </div>
                    </div>
                    <TierChip percent={a.percent} />
                    <span className="muted" style={{ fontSize: 13, width: 120, textAlign: "right" }}>
                      {a.percent === null ? "" : `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 }).format(a.percent)} % lo tiene`}
                    </span>
                  </div>
                );
              })}
            </section>
          )}
          <AchievementList
            achievements={achievements}
            storageKey={`fc:manual:${who}:${id}`}
            canMark={isOwner}
            serverMarks={serverMarks}
            featured={featuredHere}
          />
          {isOwner && (
            <p className="muted" style={{ fontSize: 13 }}>
              {serverMarks !== null ? "Los logros marcados a mano no dan XP y se guardan en tu cuenta, así que los verás desde cualquier dispositivo." : "Los logros marcados a mano no dan XP y por ahora solo se guardan en este navegador."} Cuando Steam confirme el logro, pasará a verificado solo.
            </p>
          )}
        </section>
        <aside className="side">
          <section className="card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <h2 style={{ fontSize: 20 }}>Por rareza</h2>
            {breakdown.map((b) => (
              <div key={b.tier.key} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div className="row-between" style={{ fontSize: 13 }}>
                  <span style={{ color: b.tier.color }}>{b.tier.label}</span>
                  <span className="muted">{b.got} / {b.total}</span>
                </div>
                <Track pct={(b.got / b.total) * 100} color={b.tier.color} />
              </div>
            ))}
          </section>
          <section className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <h2 style={{ fontSize: 20 }}>Foro del juego</h2>
            <p className="muted" style={{ fontSize: 14 }}>Muy pronto podrás preguntar cómo se consigue cada logro y compartir guías con otros cazadores.</p>
          </section>
        </aside>
      </div>
    </main>
  );
}
