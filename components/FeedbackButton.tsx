"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { enviarSugerencia } from "@/app/acciones";

/** Enlace del pie de página que abre un formulario para enviar sugerencias o avisar de fallos. */
export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [state, action, sending] = useActionState(enviarSugerencia, null);
  const path = usePathname();
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    box.current?.focus();
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <>
      <button type="button" className="linkish" style={{ color: "var(--link)", fontSize: 13 }} onClick={() => setOpen(true)} aria-haspopup="dialog">
        Sugerencias y fallos
      </button>
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="card modal" role="dialog" aria-modal="true" aria-label="Enviar sugerencia" onClick={(e) => e.stopPropagation()}>
            <div className="row-between">
              <h2 style={{ fontSize: 22 }}>¿Qué nos cuentas?</h2>
              <button type="button" className="btn" style={{ height: 36, padding: "0 12px" }} onClick={() => setOpen(false)} aria-label="Cerrar">✕</button>
            </div>
            {state?.ok ? (
              <>
                <p>¡Gracias! Lo hemos recibido. Cada mensaje se lee y ayuda a mejorar FullClear.</p>
                <button type="button" className="btn btn-gold" style={{ alignSelf: "flex-start" }} onClick={() => setOpen(false)}>Cerrar</button>
              </>
            ) : (
              <form action={action} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <p className="muted" style={{ fontSize: 14 }}>
                  FullClear está empezando y tu opinión cuenta mucho. Si algo falla, dinos en qué página y qué estabas haciendo.
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} role="radiogroup" aria-label="Tipo de mensaje">
                  {[["sugerencia", "Una idea"], ["fallo", "Algo falla"], ["otro", "Otra cosa"]].map(([v, l], i) => (
                    <label key={v} className="pill-radio">
                      <input type="radio" name="kind" value={v} defaultChecked={i === 0} />
                      <span>{l}</span>
                    </label>
                  ))}
                </div>
                <label className="field">
                  <span>Mensaje</span>
                  <textarea ref={box} className="input" name="message" rows={5} maxLength={2000} required minLength={5}
                    style={{ height: "auto", padding: 12, resize: "vertical" }} placeholder="Me gustaría que…" />
                </label>
                <input type="hidden" name="page" value={path} />
                <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="sr-only" />
                <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <button className="btn btn-gold" type="submit" disabled={sending}>{sending ? "Enviando…" : "Enviar"}</button>
                  {state?.error && <span role="alert" style={{ color: "#e88", fontSize: 14 }}>{state.error}</span>}
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
