"use client";

import { useActionState, useTransition } from "react";
import { borrarEvento, crearEvento } from "@/app/acciones";
import type { XpEvent } from "@/lib/db";

const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function EventAdmin({ events, today }: { events: XpEvent[]; today: string }) {
  const [state, action, saving] = useActionState(crearEvento, null);
  const [, start] = useTransition();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <form action={action} className="card settings-card">
        <h2 style={{ fontSize: 20 }}>Nuevo evento</h2>
        <label className="field">
          <span>Nombre (se muestra a los jugadores)</span>
          <input className="input" name="name" required minLength={3} maxLength={60} placeholder="Fin de semana de XP doble" />
        </label>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          <label className="field" style={{ flex: "1 1 160px" }}>
            <span>Desde (incluido)</span>
            <input className="input" type="date" name="start" required min={today} />
          </label>
          <label className="field" style={{ flex: "1 1 160px" }}>
            <span>Hasta (incluido)</span>
            <input className="input" type="date" name="end" required min={today} />
          </label>
          <label className="field" style={{ flex: "1 1 140px" }}>
            <span>XP de misiones</span>
            <select className="input" name="multiplier" defaultValue="2">
              <option value="1.5">×1,5</option>
              <option value="2">×2 (doble)</option>
              <option value="3">×3 (triple)</option>
            </select>
          </label>
        </div>
        <p className="muted" style={{ fontSize: 13 }}>
          Los días van de medianoche a medianoche, hora de España. La web lo anuncia sola 7 días antes en el inicio y en la portada.
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <button className="btn btn-gold" type="submit" disabled={saving}>{saving ? "Guardando…" : "Crear evento"}</button>
          {state?.error && <span role="alert" style={{ color: "#e88", fontSize: 14 }}>{state.error}</span>}
          {state?.ok && <span role="status" style={{ color: "var(--green)", fontSize: 14 }}>Evento creado.</span>}
        </div>
      </form>

      <section className="card settings-card">
        <h2 style={{ fontSize: 20 }}>Eventos programados</h2>
        {events.length === 0 && <p className="muted">Todavía no hay ninguno.</p>}
        {events.map((e) => {
          const status = e.end_day < today ? "Terminado" : e.start_day <= today ? "En curso" : "Programado";
          return (
            <div key={e.id} className="setting" style={{ cursor: "default" }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="strong" style={{ display: "block" }}>{e.name} · ×{String(e.multiplier).replace(".", ",")}</span>
                <span className="muted" style={{ fontSize: 13 }}>{fmt(e.start_day)} → {fmt(e.end_day)} · {status}</span>
              </span>
              <button
                type="button"
                className="btn"
                style={{ height: 36 }}
                onClick={() => {
                  if (confirm(`¿Borrar el evento «${e.name}»?`)) start(async () => void (await borrarEvento(e.id)));
                }}
              >
                Borrar
              </button>
            </div>
          );
        })}
      </section>
    </div>
  );
}
