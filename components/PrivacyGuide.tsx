import { RecheckButton } from "./RecheckButton";

/** Enlace directo a la configuración de privacidad de Steam (abre la de la cuenta con la que se tenga sesión en Steam). */
export const STEAM_PRIVACY_URL = "https://steamcommunity.com/my/edit/settings";

function Row({ label, value, hl }: { label: string; value: string; hl?: boolean }) {
  return (
    <div className={`pg-row${hl ? " hl" : ""}`}>
      <span>{label}</span>
      <span className="pg-select">
        {value}
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>
      </span>
    </div>
  );
}

/**
 * Guía paso a paso para poner públicos el perfil y los detalles de juego en Steam.
 * `reason`: «private» si el perfil es privado; «hidden» si el perfil es público pero Steam no da los logros.
 * `check`: muestra el botón de «Ya lo he hecho, comprobar» (solo con sesión iniciada).
 */
export function PrivacyGuide({ reason = "private", check = false }: { reason?: "private" | "hidden"; check?: boolean }) {
  return (
    <section className="card privacy-guide" aria-labelledby="pg-title">
      <div className="pg-head">
        <span className="pg-lock" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 7.5-2" />
          </svg>
        </span>
        <div>
          <h2 id="pg-title" style={{ fontSize: 22 }}>
            {reason === "private" ? "Tu perfil de Steam es privado" : "Steam no nos deja ver tus logros"}
          </h2>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {reason === "private"
              ? "Así Steam no comparte tus logros con nadie, tampoco con FullClear. Se arregla en un minuto:"
              : "Tu perfil es público, pero tus «Detalles de juego» siguen ocultos (o acabas de cambiarlo). Se arregla en un minuto:"}
          </p>
        </div>
      </div>

      <ol className="pg-steps">
        <li>
          <div className="pg-text">
            <b>Abre tu configuración de privacidad de Steam.</b>
            <span className="muted">Con el botón se abre directamente (si te pide entrar, usa tu cuenta de Steam). También está en Steam › tu perfil › Editar perfil › Configuración de privacidad.</span>
            <a className="btn btn-gold" href={STEAM_PRIVACY_URL} target="_blank" rel="noopener noreferrer" style={{ alignSelf: "flex-start" }}>
              Abrir la privacidad de Steam ↗
            </a>
          </div>
        </li>
        <li>
          <div className="pg-text">
            <b>Pon «Mi perfil» y «Detalles de juego» en Público.</b>
            <span className="muted">«Detalles de juego» es la importante: es la que deja ver tus juegos y logros. Lo demás (amigos, inventario…) puedes dejarlo como quieras.</span>
          </div>
          <div className="pg-mock" aria-hidden="true">
            <Row label="Mi perfil" value="Público" hl />
            <Row label="Detalles de juego" value="Público" hl />
            <Row label="Lista de amigos" value="Como quieras" />
            <Row label="Inventario" value="Como quieras" />
          </div>
        </li>
        <li>
          <div className="pg-text">
            <b>Vuelve aquí y pulsa «Comprobar».</b>
            <span className="muted">Steam guarda el cambio al momento, aunque a veces tarda unos minutos en mostrarlo. Si ocultas tu tiempo de juego no pasa nada: FullClear funciona igual.</span>
            {check && <RecheckButton />}
          </div>
        </li>
      </ol>

      <p className="muted" style={{ fontSize: 13, margin: 0 }}>
        🔒 FullClear solo <b>lee</b> datos públicos: no puede cambiar nada de tu cuenta ni ve tu contraseña. Si en algún momento quieres
        dejar de aparecer, vuelve a poner tu perfil en privado o borra tus datos en Ajustes.
      </p>
    </section>
  );
}
