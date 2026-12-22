"use client";

import { useTransition } from "react";
import { marcarSugerencia } from "@/app/acciones";
import type { FeedbackRow } from "@/lib/db";

const KIND: Record<string, string> = { sugerencia: "Idea", fallo: "Fallo", otro: "Otro" };

export function FeedbackAdmin({ items }: { items: FeedbackRow[] }) {
  const [pending, start] = useTransition();
  if (items.length === 0) return <p className="muted">Todavía no hay mensajes.</p>;
  return (
    <div className="card settings-card">
      {items.map((f) => (
        <div key={f.id} className="setting" style={{ cursor: "default", alignItems: "flex-start", opacity: f.done ? 0.55 : 1 }}>
          <span className="chip" style={{ color: f.kind === "fallo" ? "#E88" : f.kind === "sugerencia" ? "#5B9BE0" : "#9AA3B2" }}>{KIND[f.kind] ?? f.kind}</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", whiteSpace: "pre-wrap", color: "var(--text-strong)" }}>{f.message}</span>
            <span className="muted" style={{ fontSize: 12 }}>
              {new Date(f.created_at).toLocaleString("es-ES", { timeZone: "Europe/Madrid" })}
              {f.page ? ` · en ${f.page}` : ""}
              {f.steamid ? <> · <a href={`/u/${f.steamid}`} style={{ color: "var(--gold)" }}>ver perfil</a></> : " · anónimo"}
            </span>
          </span>
          <button type="button" className="btn" style={{ height: 34 }} disabled={pending} onClick={() => start(async () => void (await marcarSugerencia(f.id, !f.done)))}>
            {f.done ? "Reabrir" : "Hecho"}
          </button>
        </div>
      ))}
    </div>
  );
}
