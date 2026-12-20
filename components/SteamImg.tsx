"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Imagen que prueba varias direcciones en orden: si una falla, pasa a la siguiente.
 * Si fallan todas, muestra `fallback` (o nada, y se ve lo que haya debajo).
 */
export function SteamImg({ sources, fallback = null }: { sources: string[]; fallback?: ReactNode }) {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLImageElement>(null);

  // Si la imagen falló antes de que React se cargara, onError no salta: se comprueba aquí.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setI((n) => n + 1);
  }, [i]);

  if (i >= sources.length) return <>{fallback}</>;
  return <img ref={ref} key={sources[i]} src={sources[i]} alt="" loading="lazy" onError={() => setI((n) => n + 1)} />;
}
