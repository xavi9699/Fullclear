"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { GameSummary } from "@/lib/profile";
import { Cover, Ring } from "./ui";

type Filter = "todos" | "progreso" | "completados" | "sinEmpezar";
type Sort = "reciente" | "porcentaje" | "horas" | "nombre";

export function LibraryGrid({ games, linkSuffix = "" }: { games: GameSummary[]; linkSuffix?: string }) {
  const [filter, setFilter] = useState<Filter>("todos");
  const [sort, setSort] = useState<Sort>("reciente");
  const [q, setQ] = useState("");

  const counts = useMemo(
    () => ({
      todos: games.length,
      progreso: games.filter((g) => g.unlocked > 0 && !g.completed).length,
      completados: games.filter((g) => g.completed).length,
      sinEmpezar: games.filter((g) => g.unlocked === 0).length,
    }),
    [games],
  );

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = games.filter((g) => {
      if (needle && !g.name.toLowerCase().includes(needle)) return false;
      if (filter === "progreso") return g.unlocked > 0 && !g.completed;
      if (filter === "completados") return g.completed;
      if (filter === "sinEmpezar") return g.unlocked === 0;
      return true;
    });
    const by: Record<Sort, (a: GameSummary, b: GameSummary) => number> = {
      reciente: (a, b) => b.lastPlayed - a.lastPlayed,
      porcentaje: (a, b) => b.pct - a.pct || b.unlocked - a.unlocked,
      horas: (a, b) => b.playtimeMinutes - a.playtimeMinutes,
      nombre: (a, b) => a.name.localeCompare(b.name, "es"),
    };
    return out.sort(by[sort]);
  }, [games, filter, sort, q]);

  const tabs: [Filter, string][] = [
    ["todos", "Todos"],
    ["progreso", "En progreso"],
    ["completados", "Completados"],
    ["sinEmpezar", "Sin empezar"],
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        {tabs.map(([k, label]) => (
          <button key={k} type="button" className="pill" aria-pressed={filter === k} onClick={() => setFilter(k)}>
            {label} · {counts[k]}
          </button>
        ))}
        <div style={{ flex: "1 1 200px" }} />
        <label className="sr-only" htmlFor="orden">Ordenar</label>
        <select id="orden" className="input" style={{ height: 36 }} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="reciente">Jugados recientemente</option>
          <option value="porcentaje">Más completados</option>
          <option value="horas">Más horas</option>
          <option value="nombre">Nombre</option>
        </select>
        <label className="sr-only" htmlFor="buscar-juego">Buscar juego</label>
        <input id="buscar-juego" className="input" style={{ height: 36, width: 220 }} placeholder="Buscar juego…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {list.length === 0 ? (
        <p className="muted">No hay juegos que coincidan.</p>
      ) : (
        <div className="games">
          {list.map((g) => (
            <Link key={g.appid} href={`/juego/${g.appid}${linkSuffix}`} className={`card game-card${g.completed ? " done" : ""}`}>
              <Cover appid={g.appid} name={g.name} done={g.completed} />
              <div className="game-body" style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Ring pct={g.pct} done={g.completed} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="game-name" style={{ display: "block" }}>{g.name}</span>
                  <span style={{ fontSize: 12, color: g.completed ? "var(--gold)" : "var(--muted)", fontWeight: g.completed ? 600 : 400 }}>
                    {g.completed ? "100 % · completado" : `${g.unlocked} / ${g.total} · ${g.pct} %`}
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
