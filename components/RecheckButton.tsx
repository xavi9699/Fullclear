"use client";

import { useState } from "react";
import { comprobarPerfil } from "@/app/acciones";
import { RefreshButton } from "./RefreshButton";

/** Botón «Ya lo he hecho público: comprobar otra vez». */
export function RecheckButton() {
  const [tried, setTried] = useState(false);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
      <RefreshButton
        className="btn btn-gold"
        action={async () => {
          const r = await comprobarPerfil();
          if (r.ok) setTried(true);
          return r;
        }}
        label="Ya lo he puesto público: comprobar otra vez"
        pendingLabel="Comprobando en Steam…"
        doneLabel="Comprobado"
      />
      {tried && (
        <span style={{ fontSize: 13 }}>
          Si sigue saliendo este aviso, Steam todavía no lo muestra como público. A veces tarda unos minutos: vuelve a probar en un rato.
        </span>
      )}
    </div>
  );
}
