"use client";

import { useEffect, useMemo, useState } from "react";
import type { Achievement } from "@/lib/steam";
import { TIERS, TIER_ORDER, tierFor, type TierKey } from "@/lib/xp";
import { AchIcon, TierChip } from "./ui";
import { destacarLogro, marcarManual } from "@/app/acciones";

type Filter = "todos" | "pendientes" | "conseguidos";
type Sort = "raros" | "comunes" | "recientes";

function fmtPct(p: number | null) {
  return p === null ? "—" : `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 }).format(p)} %`;
}
function fmtDate(unix: number) {
  return new Date(unix * 1000).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
}

const Check = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5FB37D" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
);

export function AchievementList({
  achievements,
  storageKey,
  canMark,
  serverMarks,
  featured = null,
}: {
  achievements: Achievement[];
  storageKey: string;
  canMark: boolean;
  /** Marcados guardados en la base de datos. null = no hay base de datos: se guardan en el navegador. */
  serverMarks: string[] | null;
  /** Logros de este juego que el jugador ha destacado. null = no se puede destacar (no es tuyo o no hay base de datos). */
  featured?: string[] | null;
}) {
  const [filter, setFilter] = useState<Filter>("todos");
  const [sort, setSort] = useState<Sort>("raros");
  const [tier, setTier] = useState<TierKey | "todas">("todas");
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [manual, setManual] = useState<Set<string>>(new Set(serverMarks ?? []));
  const [stars, setStars] = useState<Set<string>>(new Set(featured ?? []));
  const [starMsg, setStarMsg] = useState("");

  function toggleStar(apiname: string) {
    const on = !stars.has(apiname);
    setStars((prev) => {
      const next = new Set(prev);
      if (on) next.add(apiname);
      else next.delete(apiname);
      return next;
    });
    destacarLogro(Number(storageKey.split(":").pop()), apiname, on).then((r) => {
      if (r.ok) {
        setStarMsg(on ? "Añadido a tus logros destacados." : "Quitado de tus destacados.");
        return;
      }
      setStars((prev) => {
        const back = new Set(prev);
        if (on) back.delete(apiname);
        else back.add(apiname);
        return back;
      });
      setStarMsg(r.full ? "Ya tienes 6 logros destacados. Quita alguno (aquí o en Ajustes) para añadir otro." : "No se ha podido guardar.");
    });
  }
  const useServer = serverMarks !== null;

  useEffect(() => {
    let local: string[] = [];
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) local = JSON.parse(raw) as string[];
    } catch {}
    if (!useServer) {
      setManual(new Set(local));
      return;
    }
    // Marcados de la v0.1 (guardados en este navegador): se suben una vez a la base de datos y se borran de aquí.
    if (local.length > 0 && canMark) {
      setManual((prev) => new Set([...prev, ...local]));
      marcarManual(Number(storageKey.split(":").pop()), local, true).then((r) => {
        if (r.ok) {
          try {
            localStorage.removeItem(storageKey);
          } catch {}
        }
      });
    }
  }, [storageKey, useServer, canMark]);

  function toggleManual(apiname: string) {
    const on = !manual.has(apiname);
    setManual((prev) => {
      const next = new Set(prev);
      if (on) next.add(apiname);
      else next.delete(apiname);
      if (!useServer) {
        try {
          localStorage.setItem(storageKey, JSON.stringify([...next]));
        } catch {}
      }
      return next;
    });
    if (useServer) {
      marcarManual(Number(storageKey.split(":").pop()), [apiname], on).then((r) => {
        if (!r.ok) {
          // No se pudo guardar: se deshace el cambio para no engañar al usuario.
          setManual((prev) => {
            const back = new Set(prev);
            if (on) back.delete(apiname);
            else back.add(apiname);
            return back;
          });
        }
      });
    }
  }

  const counts = {
    todos: achievements.length,
    pendientes: achievements.filter((a) => !a.achieved).length,
    conseguidos: achievements.filter((a) => a.achieved).length,
  };

  const list = useMemo(() => {
    const out = achievements.filter((a) => {
      if (filter === "pendientes" && a.achieved) return false;
      if (filter === "conseguidos" && !a.achieved) return false;
      if (tier !== "todas" && tierFor(a.percent).key !== tier) return false;
      return true;
    });
    const p = (a: Achievement) => a.percent ?? 100;
    if (sort === "raros") out.sort((a, b) => p(a) - p(b));
    if (sort === "comunes") out.sort((a, b) => p(b) - p(a));
    if (sort === "recientes") out.sort((a, b) => b.unlocktime - a.unlocktime || p(a) - p(b));
    return out;
  }, [achievements, filter, sort, tier]);

  const tabs: [Filter, string][] = [["todos", "Todos"], ["pendientes", "Pendientes"], ["conseguidos", "Conseguidos"]];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        {tabs.map(([k, label]) => (
          <button key={k} type="button" className="pill" aria-pressed={filter === k} onClick={() => setFilter(k)}>{label} · {counts[k]}</button>
        ))}
        <div style={{ flex: "1 1 40px" }} />
        <label className="sr-only" htmlFor="rareza">Rareza</label>
        <select id="rareza" className="input" style={{ height: 36 }} value={tier} onChange={(e) => setTier(e.target.value as TierKey | "todas")}>
          <option value="todas">Todas las rarezas</option>
          {TIER_ORDER.map((k) => <option key={k} value={k}>{TIERS[k].label}</option>)}
        </select>
        <label className="sr-only" htmlFor="orden-logros">Ordenar</label>
        <select id="orden-logros" className="input" style={{ height: 36 }} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="raros">Más raros primero</option>
          <option value="comunes">Más comunes primero</option>
          <option value="recientes">Conseguidos recientemente</option>
        </select>
      </div>

      {featured !== null && (
        <p className="muted" style={{ fontSize: 13 }} aria-live="polite">
          {starMsg || "Pulsa la estrella de un logro conseguido para destacarlo en tu perfil (hasta 6)."}
        </p>
      )}

      <div className="card ach-list">
        {list.length === 0 && <p className="muted" style={{ padding: 20 }}>No hay logros con estos filtros.</p>}
        {list.map((a) => {
          const t = tierFor(a.percent);
          const secret = a.hidden && !a.achieved && !revealed.has(a.apiname);
          const isManual = !a.achieved && manual.has(a.apiname);
          return (
            <div key={a.apiname} className={`ach${a.achieved ? " got" : ""}`}>
              <AchIcon src={a.achieved ? a.icon : a.icongray || a.icon} percent={a.percent} />
              <div className="ach-main">
                <div className="ach-title">
                  <span>{secret ? "Logro secreto" : a.name}</span>
                  <TierChip percent={a.percent} />
                </div>
                <div className="muted" style={{ fontSize: 14, marginTop: 4 }}>
                  {secret ? (
                    <>
                      Descripción oculta para evitar spoilers.{" "}
                      <button type="button" className="linkish" onClick={() => setRevealed(new Set(revealed).add(a.apiname))}>Revelar</button>
                    </>
                  ) : (
                    a.description || "Sin descripción."
                  )}
                </div>
                <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>
                  {fmtPct(a.percent)} de jugadores
                  {a.achieved && a.unlocktime > 0 && ` · conseguido el ${fmtDate(a.unlocktime)}`}
                </div>
              </div>
              <span className="ach-xp" style={{ color: a.achieved ? "var(--text-strong)" : "var(--muted)" }}>{t.xp} XP</span>
              {a.achieved ? (
                <span className="ach-state" style={{ color: "#5FB37D", fontWeight: 600 }}>
                  <Check />Verificado
                  {featured !== null && (
                    <button
                      type="button"
                      className={`star${stars.has(a.apiname) ? " on" : ""}`}
                      aria-pressed={stars.has(a.apiname)}
                      aria-label={stars.has(a.apiname) ? `Quitar «${a.name}» de destacados` : `Destacar «${a.name}» en tu perfil`}
                      title={stars.has(a.apiname) ? "Quitar de destacados" : "Destacar en tu perfil"}
                      onClick={() => toggleStar(a.apiname)}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill={stars.has(a.apiname) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
                      </svg>
                    </button>
                  )}
                </span>
              ) : canMark ? (
                <label className="ach-state" style={{ color: isManual ? "var(--text)" : "var(--link)" }}>
                  <input type="checkbox" checked={isManual} onChange={() => toggleManual(a.apiname)} />
                  {isManual ? "Manual · sin XP" : "Marcar a mano"}
                </label>
              ) : (
                <span className="ach-state muted">Pendiente</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
