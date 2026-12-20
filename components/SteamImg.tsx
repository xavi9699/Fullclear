"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Imagen que prueba varias direcciones en orden: si una falla, pasa a la siguiente.
 * Si fallan todas, muestra `fallback` (o nada, y se ve lo que haya debajo).
 */
export function SteamImg({ sources, fallback = null }: { sources: string[]; fallback?: ReactNode }) {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLImageElement>(null);

  // Si la imagen falló antes de que React se cargara, onError ya no salta.
  // Ojo: una imagen "lazy" que aún no se ha pedido también parece "completa" y sin tamaño,
  // así que solo se comprueba si de verdad se llegó a pedir (currentSrc) y, para estar seguros,
  // se vuelve a cargar aparte antes de darla por rota.
  useEffect(() => {
    const img = ref.current;
    if (!img || !img.complete || img.naturalWidth > 0 || !img.currentSrc) return;
    let cancelled = false;
    const probe = new Image();
    probe.onerror = () => {
      if (!cancelled) setI((n) => n + 1);
    };
    probe.referrerPolicy = "no-referrer";
    probe.src = img.currentSrc;
    return () => {
      cancelled = true;
    };
  }, [i]);

  if (i >= sources.length) return <>{fallback}</>;
  return (
    <img
      ref={ref}
      key={sources[i]}
      src={sources[i]}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setI((n) => n + 1)}
    />
  );
}
