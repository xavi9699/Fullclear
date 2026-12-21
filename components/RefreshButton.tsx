"use client";

import { useEffect, useState, useTransition } from "react";

/**
 * Botón que pide datos frescos a Steam. Respeta la espera entre sincronizaciones:
 * si el servidor dice que hay que esperar, muestra una cuenta atrás en lugar de no hacer nada.
 */
export function RefreshButton({
  action,
  label,
  pendingLabel = "Consultando a Steam…",
  doneLabel = "Actualizado",
  className = "btn",
}: {
  action: () => Promise<{ ok: boolean; wait?: number }>;
  label: string;
  pendingLabel?: string;
  doneLabel?: string;
  className?: string;
}) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const text = pending ? pendingLabel : wait > 0 ? `Espera ${wait} s` : done ? doneLabel : label;

  return (
    <button
      type="button"
      className={className}
      disabled={pending || wait > 0}
      aria-live="polite"
      title={wait > 0 ? "Para no saturar Steam, se puede actualizar una vez por minuto." : undefined}
      onClick={() =>
        start(async () => {
          const r = await action();
          if (r.ok) setDone(true);
          else if (r.wait) setWait(r.wait);
        })
      }
    >
      <svg className={pending ? "spin" : undefined} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12a9 9 0 1 1-2.64-6.36" />
        <path d="M21 3v6h-6" />
      </svg>
      {text}
    </button>
  );
}
