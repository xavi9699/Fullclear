"use client";

import { borrarMisDatos } from "@/app/acciones";

/** Enlace discreto para borrar todos tus datos de FullClear (con confirmación). */
export function DeleteData() {
  return (
    <form
      action={borrarMisDatos}
      onSubmit={(e) => {
        if (!confirm("Se borrarán tu cuenta de FullClear, tus estadísticas guardadas y tus logros marcados a mano. Tus datos de Steam no se tocan. ¿Continuar?")) e.preventDefault();
      }}
    >
      <button type="submit" className="linkish" style={{ color: "var(--muted)", fontSize: 13 }}>Borrar mis datos de FullClear</button>
    </form>
  );
}
