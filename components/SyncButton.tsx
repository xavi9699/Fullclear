"use client";

import { sincronizarJuego } from "@/app/acciones";
import { RefreshButton } from "./RefreshButton";

/** Botón «Sincronizar ahora» de la ficha de juego. */
export function SyncButton({ appid }: { appid: number }) {
  return <RefreshButton action={() => sincronizarJuego(appid)} label="Sincronizar ahora" pendingLabel="Sincronizando…" />;
}
