"use client";

import { useState, useTransition } from "react";
import { comprobarMisiones } from "@/app/acciones";

/** «Comprobar ahora»: vuelve a mirar en Steam los logros de los juegos jugados estos días. */
export function CheckMissions() {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn"
      disabled={pending}
      aria-live="polite"
      onClick={() => start(async () => { await comprobarMisiones(); setDone(true); })}
    >
      <svg className={pending ? "spin" : undefined} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12a9 9 0 1 1-2.64-6.36" />
        <path d="M21 3v6h-6" />
      </svg>
      {pending ? "Comprobando en Steam…" : done ? "Comprobado" : "Comprobar ahora"}
    </button>
  );
}
