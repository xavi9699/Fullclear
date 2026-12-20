"use client";

import { useState, useTransition } from "react";
import { comprobarPerfil } from "@/app/acciones";

/** Botón «Ya lo he hecho público: comprobar otra vez». */
export function RecheckButton() {
  const [pending, start] = useTransition();
  const [tries, setTries] = useState(0);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
      <button
        type="button"
        className="btn btn-gold"
        disabled={pending}
        onClick={() => start(async () => { await comprobarPerfil(); setTries((n) => n + 1); })}
      >
        {pending ? "Comprobando en Steam…" : "Ya lo he puesto público: comprobar otra vez"}
      </button>
      {tries > 0 && !pending && (
        <span style={{ fontSize: 13 }}>
          Steam todavía no lo muestra como público. A veces tarda unos minutos en aplicar el cambio: vuelve a probar en un rato.
        </span>
      )}
    </div>
  );
}
