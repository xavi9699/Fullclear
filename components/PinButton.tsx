"use client";

import { useState, useTransition } from "react";
import { fijarJuego } from "@/app/acciones";

/** Fijar el juego en la parte de arriba de tu vitrina. */
export function PinButton({ appid, initial }: { appid: number; initial: boolean }) {
  const [pinned, setPinned] = useState(initial);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <span style={{ display: "inline-flex", flexDirection: "column", gap: 4, alignItems: "flex-end" }}>
      <button
        type="button"
        className="btn"
        aria-pressed={pinned}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await fijarJuego(appid, !pinned);
            if (r.ok) {
              setPinned(!pinned);
              setMsg("");
            } else setMsg(r.full ? "Ya tienes 8 juegos fijados. Quita alguno en Ajustes." : "No se ha podido guardar.");
          })
        }
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill={pinned ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 17v5M9 3h6l-1 6 4 4H6l4-4z" />
        </svg>
        {pinned ? "Fijado en tu vitrina" : "Fijar en mi vitrina"}
      </button>
      {msg && <span className="muted" role="alert" style={{ fontSize: 12 }}>{msg}</span>}
    </span>
  );
}
