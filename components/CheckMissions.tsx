"use client";

import { comprobarMisiones } from "@/app/acciones";
import { RefreshButton } from "./RefreshButton";

/** «Comprobar ahora»: vuelve a mirar en Steam los logros de los juegos jugados estos días. */
export function CheckMissions() {
  return <RefreshButton action={comprobarMisiones} label="Comprobar ahora" pendingLabel="Comprobando en Steam…" doneLabel="Comprobado" />;
}
