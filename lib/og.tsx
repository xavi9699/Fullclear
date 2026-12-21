// Imágenes para compartir (Open Graph): la tarjeta de perfil y la tarjeta general de FullClear.
// Se dibujan con ImageResponse (Satori): solo admite flexbox y estilos en línea.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { headers } from "next/headers";
import { rankFor, roman, tierFor } from "./xp";

export const OG_SIZE = { width: 1200, height: 630 };

const BG = "#0E1117";
const TEXT = "#F2EFE8";
const MUTED = "#9AA3B2";
const GOLD = "#C9A55C";

async function fonts() {
  const dir = join(process.cwd(), "assets", "fonts");
  const [w500, w700, w800] = await Promise.all(
    ["manrope-500.woff", "manrope-700.woff", "manrope-800.woff"].map((f) => readFile(join(dir, f))),
  );
  return [
    { name: "Manrope", data: w500, weight: 500 as const, style: "normal" as const },
    { name: "Manrope", data: w700, weight: 700 as const, style: "normal" as const },
    { name: "Manrope", data: w800, weight: 800 as const, style: "normal" as const },
  ];
}

/** Dirección pública de la web (para escribirla en la tarjeta). */
export async function siteHost(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-host") ?? h.get("host") ?? "fullclear";
}

const num = (n: number) => new Intl.NumberFormat("es-ES", { useGrouping: "always" } as Intl.NumberFormatOptions).format(n);
const pct = (p: number | null) => (p === null ? "—" : `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 }).format(p)} %`);

function Mark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.16 4.63A9 9 0 1 0 20.69 9.67" stroke="#E8E6E1" strokeWidth="2" />
      <path d="M7.6 12.4l3.2 3.2L21.2 5.2" stroke={GOLD} strokeWidth="2.4" />
    </svg>
  );
}

/** Mini logros decorativos del fondo, como la lluvia de la web. */
function Decor() {
  const items = [
    { x: 1080, y: 40, s: 34, c: "#D9B25F", o: 0.22 },
    { x: 1130, y: 230, s: 22, c: "#5B9BE0", o: 0.2 },
    { x: 960, y: 120, s: 18, c: "#A77BE6", o: 0.22 },
    { x: 1010, y: 520, s: 26, c: "#5FB37D", o: 0.18 },
    { x: 60, y: 560, s: 20, c: "#9AA3B2", o: 0.16 },
    { x: 720, y: 40, s: 16, c: "#5B9BE0", o: 0.16 },
  ];
  return (
    <>
      {items.map((d, i) => (
        <svg key={i} width={d.s} height={d.s} viewBox="0 0 24 24" fill="none" stroke={d.c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
          style={{ position: "absolute", left: d.x, top: d.y, opacity: d.o }}>
          {i % 2 === 0 ? (
            <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
          ) : (
            <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
          )}
        </svg>
      ))}
    </>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Manrope", color: TEXT,
        backgroundColor: BG,
        backgroundImage: "radial-gradient(circle at 18% 0%, rgba(201,165,92,0.28), rgba(14,17,23,0) 55%), radial-gradient(circle at 100% 100%, rgba(91,155,224,0.16), rgba(14,17,23,0) 50%)",
      }}
    >
      <Decor />
      <div style={{ position: "absolute", inset: 0, border: `2px solid rgba(201,165,92,0.35)`, borderRadius: 28, margin: 18 }} />
      {children}
    </div>
  );
}

function CallToAction({ host, label }: { host: string; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <div style={{ display: "flex", background: GOLD, color: BG, fontWeight: 800, fontSize: 26, padding: "14px 28px", borderRadius: 999, letterSpacing: -0.5 }}>
        {label}
      </div>
      <div style={{ display: "flex", fontSize: 22, color: MUTED, fontWeight: 500 }}>{host}</div>
    </div>
  );
}

export interface ProfileCardData {
  name: string;
  avatar: string;
  level: number | null;
  prestige: number;
  unlocked: number | null;
  completed: number | null;
  legendary: number | null;
  featured: { name: string; gameName: string; icon: string; percent: number | null }[];
}

export async function profileCard(d: ProfileCardData): Promise<ImageResponse> {
  const host = await siteHost();
  const hasStats = d.level !== null;
  const rank = d.level !== null ? rankFor(d.level).current : null;
  const name = d.name.length > 22 ? d.name.slice(0, 21) + "…" : d.name;

  return new ImageResponse(
    (
      <Frame>
        <div style={{ display: "flex", flexDirection: "column", width: "100%", padding: "64px 72px 58px", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 56 }}>
            {/* Avatar con aro dorado y sello de prestigio */}
            <div style={{ display: "flex", position: "relative", width: 230, height: 230, flexShrink: 0 }}>
              <div style={{ display: "flex", width: 230, height: 230, borderRadius: 999, border: `6px solid ${GOLD}`, padding: 8, boxShadow: "0 0 60px rgba(201,165,92,0.35)" }}>
                {d.avatar ? (
                  <img src={d.avatar} width={202} height={202} style={{ borderRadius: 999, objectFit: "cover" }} />
                ) : (
                  <div style={{ display: "flex", width: 202, height: 202, borderRadius: 999, background: "#252C38", alignItems: "center", justifyContent: "center", fontSize: 90, fontWeight: 800 }}>
                    {d.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>
              {d.prestige > 0 && (
                <div style={{ display: "flex", position: "absolute", bottom: -14, left: 0, right: 0, justifyContent: "center" }}>
                  <div style={{ display: "flex", background: GOLD, color: BG, fontWeight: 800, fontSize: 22, padding: "6px 18px", borderRadius: 999 }}>
                    Prestigio {roman(d.prestige)}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14, flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, color: MUTED, fontSize: 24, fontWeight: 700 }}>
                <Mark size={34} />
                <span style={{ display: "flex" }}>Full<span style={{ fontWeight: 800, color: TEXT }}>Clear</span></span>
              </div>
              <div style={{ display: "flex", fontSize: 72, fontWeight: 800, letterSpacing: -2, lineHeight: 1.05 }}>{name}</div>
              {hasStats ? (
                <div style={{ display: "flex", alignItems: "baseline", gap: 16, fontSize: 34, fontWeight: 800 }}>
                  <span style={{ color: GOLD }}>Nivel {d.level}</span>
                  <span style={{ color: MUTED, fontWeight: 700 }}>· {rank}</span>
                </div>
              ) : (
                <div style={{ display: "flex", fontSize: 30, color: MUTED, fontWeight: 700 }}>Cazador de logros en FullClear</div>
              )}
              {hasStats && (
                <div style={{ display: "flex", gap: 16, marginTop: 10 }}>
                  {[
                    { label: "Logros", value: num(d.unlocked ?? 0), color: TEXT },
                    { label: "Juegos al 100 %", value: num(d.completed ?? 0), color: GOLD },
                    { label: "Legendarios", value: num(d.legendary ?? 0), color: "#D9B25F" },
                  ].map((s) => (
                    <div key={s.label} style={{ display: "flex", flexDirection: "column", background: "rgba(22,27,36,0.92)", border: "1px solid #2A3240", borderRadius: 18, padding: "14px 22px", minWidth: 170 }}>
                      <span style={{ fontSize: 17, color: MUTED, fontWeight: 700, letterSpacing: 1.5, textTransform: "uppercase" }}>{s.label}</span>
                      <span style={{ fontSize: 40, fontWeight: 800, color: s.color, letterSpacing: -1 }}>{s.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 24 }}>
            {d.featured.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <span style={{ fontSize: 17, color: MUTED, fontWeight: 700, letterSpacing: 1.5, textTransform: "uppercase" }}>Sus logros más raros</span>
                <div style={{ display: "flex", gap: 14 }}>
                  {d.featured.slice(0, 3).map((a, i) => {
                    const t = tierFor(a.percent);
                    return (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(22,27,36,0.92)", border: `1px solid ${t.color}`, borderRadius: 14, padding: 8, paddingRight: 16 }}>
                        {a.icon ? (
                          <img src={a.icon} width={44} height={44} style={{ borderRadius: 8 }} />
                        ) : (
                          <div style={{ display: "flex", width: 44, height: 44, borderRadius: 8, background: "#252C38" }} />
                        )}
                        <span style={{ fontSize: 22, fontWeight: 800, color: t.color }}>{pct(a.percent)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div style={{ display: "flex" }} />
            )}
            <CallToAction host={host} label="¡Únete a la caza!" />
          </div>
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}

export async function brandCard(): Promise<ImageResponse> {
  const host = await siteHost();
  return new ImageResponse(
    (
      <Frame>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: "100%", gap: 22, padding: "56px 80px", textAlign: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Mark size={76} />
            <div style={{ display: "flex", fontSize: 44, color: MUTED, fontWeight: 700, letterSpacing: -1 }}>
              Full<span style={{ fontWeight: 800, color: TEXT }}>Clear</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", fontSize: 64, fontWeight: 800, letterSpacing: -2, lineHeight: 1.1 }}>
            <span>Tu caza de logros de Steam,</span>
            <span style={{ color: GOLD }}>hasta el 100 %</span>
          </div>
          <div style={{ display: "flex", fontSize: 28, color: MUTED, fontWeight: 500 }}>Progreso · XP por rareza · Niveles y prestigio</div>
          <div style={{ display: "flex", marginTop: 14 }}>
            <CallToAction host={host} label="¡Únete gratis!" />
          </div>
        </div>
      </Frame>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}
