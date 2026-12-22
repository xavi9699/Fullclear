import Link from "next/link";
import { notFound } from "next/navigation";
import { getAppDetails, getGlobalPercents, getSchema } from "@/lib/steam";
import { COMPLETION_BONUS, TIERS, TIER_ORDER, tierFor } from "@/lib/xp";
import { num, pct1 } from "@/lib/format";
import { AchIcon, Cover, TierChip } from "./ui";

const SINGULAR: Record<string, string> = { legendario: "legendario", epico: "épico", raro: "raro", pocoComun: "poco común", comun: "común" };
const PLURAL: Record<string, string> = { legendario: "legendarios", epico: "épicos", raro: "raros", pocoComun: "poco comunes", comun: "comunes" };

/** Página pública de un juego (sin iniciar sesión): todos sus logros, su rareza y su XP. Pensada también para Google. */
export async function PublicGame({ id }: { id: number }) {
  const [details, schema, percents] = await Promise.all([getAppDetails(id), getSchema(id), getGlobalPercents(id)]);
  if (!schema || schema.length === 0) {
    if (!details) notFound();
    return (
      <main className="page container">
        <div className="card" style={{ maxWidth: 640 }}>
          <h1 style={{ fontSize: 28 }}>{details.name}</h1>
          <p className="muted" style={{ marginTop: 10 }}>Este juego no tiene logros en Steam.</p>
        </div>
      </main>
    );
  }
  const name = details?.name ?? `Juego ${id}`;
  const list = schema
    .map((s) => ({ ...s, percent: percents[s.name] ?? null }))
    .sort((a, b) => (b.percent ?? 0) - (a.percent ?? 0));
  const totalXp = list.reduce((s, a) => s + tierFor(a.percent).xp, 0);
  const bonus = Math.round(totalXp * COMPLETION_BONUS);
  const rarest = [...list].sort((a, b) => (a.percent ?? 100) - (b.percent ?? 100))[0];
  const counts = TIER_ORDER.map((k) => ({ tier: TIERS[k], n: list.filter((a) => tierFor(a.percent).key === k).length })).filter((c) => c.n > 0);

  // Datos estructurados para buscadores
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name,
    description: details?.description || undefined,
    image: details?.header || undefined,
    url: `https://store.steampowered.com/app/${id}/`,
  };

  return (
    <main className="page container" style={{ gap: 28 }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <p className="muted" style={{ fontSize: 13 }}><Link href="/">FullClear</Link> / Logros / {name}</p>

      <section className="card" style={{ padding: 0, overflow: "hidden", display: "flex", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 360px", minWidth: 0 }}><Cover appid={id} name={name} /></div>
        <div style={{ flex: "2 1 480px", padding: 28, display: "flex", flexDirection: "column", gap: 14, justifyContent: "center" }}>
          <h1 style={{ fontSize: 34 }}>Logros de {name}</h1>
          {details?.description && <p className="muted" style={{ fontSize: 14 }}>{details.description}</p>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 22, fontSize: 14 }} className="muted">
            <span><b className="strong">{list.length}</b> logros</span>
            <span><b className="strong">{num(totalXp + bonus)} XP</b> al completarlo en FullClear</span>
            {rarest?.percent !== null && rarest && <span>El más raro lo tiene el <b className="strong">{pct1(rarest.percent)}</b> de los jugadores</span>}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {counts.map((c) => <span key={c.tier.key} className="chip" style={{ color: c.tier.color }}>{c.n} {c.n === 1 ? SINGULAR[c.tier.key] : PLURAL[c.tier.key]}</span>)}
          </div>
        </div>
      </section>

      <div className="card my-rank">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="strong">¿Cuántos tienes tú?</div>
          <div className="muted" style={{ fontSize: 14 }}>Entra con Steam y verás tu progreso en este juego, la XP que te dan sus logros y cuáles te faltan.</div>
        </div>
        <a className="btn btn-gold" href="/api/auth/steam">Entrar con Steam</a>
      </div>

      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 className="section-title">Todos los logros, del más común al más raro</h2>
        <div className="card ach-list">
          {list.map((a) => (
            <div key={a.name} className="ach">
              <AchIcon src={a.icon} percent={a.percent} />
              <div className="ach-main">
                <div className="ach-title">
                  <span>{a.hidden ? "Logro secreto" : a.displayName}</span>
                  <TierChip percent={a.percent} />
                </div>
                <div className="muted" style={{ fontSize: 14, marginTop: 4 }}>
                  {a.hidden ? "Descripción oculta para evitar spoilers. Entra para revelarla." : a.description || "Sin descripción."}
                </div>
                <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>{pct1(a.percent)} de los jugadores lo tienen</div>
              </div>
              <span className="ach-xp">{tierFor(a.percent).xp} XP</span>
            </div>
          ))}
        </div>
      </section>
      <p className="muted" style={{ fontSize: 13 }}>
        Nombres, iconos y porcentajes obtenidos de la API web de Steam. Los textos salen en español cuando el juego los tiene traducidos.
      </p>
    </main>
  );
}
