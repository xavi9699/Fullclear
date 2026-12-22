"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Barra de «Analizando tu biblioteca». En cada recarga de la página el servidor analiza otra tanda de juegos,
 * así que mientras quede algo pendiente se vuelve a pedir la página sola, sin que el jugador tenga que hacer nada.
 */
export function LibraryLoader({ pending, target }: { pending: number; target: number }) {
  const router = useRouter();
  const prev = useRef<number | null>(null);
  const [stalls, setStalls] = useState(0);
  const done = Math.max(0, target - pending);
  const pct = target > 0 ? Math.round((done / target) * 100) : 0;

  useEffect(() => {
    if (pending <= 0) return;
    // Si en una tanda no se avanza (Steam lento, por ejemplo), se reintenta un par de veces y luego se para.
    let s = stalls;
    if (prev.current !== null) s = pending < prev.current ? 0 : stalls + 1;
    prev.current = pending;
    if (s !== stalls) setStalls(s);
    if (s >= 3) return;
    const t = setTimeout(() => router.refresh(), 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  const stopped = stalls >= 3;
  return (
    <div className="card loader-card" role="status" aria-live="polite">
      <div className="row-between" style={{ gap: 12 }}>
        <span className="strong">{stopped ? "Análisis en pausa" : "Analizando tu biblioteca…"}</span>
        <span className="muted" style={{ fontSize: 14 }}>
          {done} de {target} juegos
        </span>
      </div>
      <div className="loader-track" aria-hidden="true">
        <span style={{ width: `${Math.max(pct, 3)}%` }} className={stopped ? "" : "moving"} />
      </div>
      <p className="muted" style={{ fontSize: 13, margin: 0 }}>
        {stopped
          ? "Steam va lento ahora mismo. Lo que falta se analizará en tu próxima visita, o recarga la página en un rato."
          : "Primero van tus juegos más recientes y más jugados. Puedes ir mirando: tu nivel y tus estadísticas se completan solos mientras esta página siga abierta."}
      </p>
    </div>
  );
}
