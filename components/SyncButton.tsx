"use client";

import { useState, useTransition } from "react";
import { sincronizarJuego } from "@/app/acciones";

/** Botón «Sincronizar ahora» de la ficha de juego. */
export function SyncButton({ appid }: { appid: number }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);

  function sync() {
    setDone(false);
    start(async () => {
      const r = await sincronizarJuego(appid);
      setDone(r.ok);
    });
  }

  return (
    <button type="button" className="btn" onClick={sync} disabled={pending} aria-live="polite">
      <svg className={pending ? "spin" : undefined} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12a9 9 0 1 1-2.64-6.36" />
        <path d="M21 3v6h-6" />
      </svg>
      {pending ? "Sincronizando…" : done ? "Actualizado" : "Sincronizar ahora"}
    </button>
  );
}
