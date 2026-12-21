"use client";

import { useEffect, useRef, useState } from "react";

/** Botón «Compartir» del perfil: vista previa de la tarjeta, copiar enlace, compartir y descargar la imagen. */
export function ShareProfile({ steamid, own }: { steamid: string; own: boolean }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [origin, setOrigin] = useState("");
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    setCanShare(typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    panel.current?.querySelector<HTMLElement>("button, a")?.focus();
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const url = `${origin}/u/${steamid}`;
  const image = `/u/${steamid}/opengraph-image`;
  const text = own ? "Mira mi progreso de logros en FullClear. ¿Te atreves a superarme?" : "Mira este perfil de logros en FullClear";

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <>
      <button type="button" className="btn btn-gold" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" />
        </svg>
        {own ? "Compartir mi perfil" : "Compartir"}
      </button>
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="card modal" role="dialog" aria-modal="true" aria-label="Compartir perfil" ref={panel} onClick={(e) => e.stopPropagation()}>
            <div className="row-between">
              <h2 style={{ fontSize: 22 }}>{own ? "Comparte tu tarjeta" : "Compartir perfil"}</h2>
              <button type="button" className="btn" style={{ height: 36, padding: "0 12px" }} onClick={() => setOpen(false)} aria-label="Cerrar">✕</button>
            </div>
            <p className="muted" style={{ fontSize: 14 }}>
              Al pegar el enlace en Discord, WhatsApp, X o Telegram aparecerá esta tarjeta.
            </p>
            <img className="share-preview" src={image} alt="Vista previa de la tarjeta para compartir" width={1200} height={630} />
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-gold" onClick={copy}>{copied ? "¡Enlace copiado!" : "Copiar enlace"}</button>
              {canShare && (
                <button type="button" className="btn" onClick={() => navigator.share({ title: "FullClear", text, url }).catch(() => {})}>Compartir…</button>
              )}
              <a className="btn" href={image} download={`fullclear-${steamid}.png`}>Descargar imagen</a>
            </div>
            <input className="input" readOnly value={url} aria-label="Enlace del perfil" onFocus={(e) => e.currentTarget.select()} />
          </div>
        </div>
      )}
    </>
  );
}
