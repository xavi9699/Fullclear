import Link from "next/link";
import { Logo } from "./Logo";
import { getSessionSteamId } from "@/lib/session";
import { getPlayer, isDemo } from "@/lib/steam";
import { DISCORD_URL } from "@/lib/site";
import { DiscordIcon } from "./DiscordIcon";

export async function Header() {
  const me = await getSessionSteamId();
  // Si Steam no responde, la cabecera se pinta igual (sin avatar) y el error lo muestra la página.
  const player = me ? await getPlayer(me).catch(() => null) : null;
  return (
    <>
      {isDemo() && (
        <div className="demo-bar">
          Modo demo: datos de ejemplo. Añade tu clave de la API de Steam para usar datos reales.
        </div>
      )}
      <header className="site-header">
        <div className="container bar">
          <Link href={me ? "/inicio" : "/"} aria-label="FullClear, inicio"><Logo /></Link>
          <nav className="nav" aria-label="Principal">
            {me ? (
              <>
                <Link href="/inicio">Inicio</Link>
                <Link href="/biblioteca">Biblioteca</Link>
                <Link href="/ranking">Ranking</Link>
                <Link href={`/u/${me}`}>Mi perfil</Link>
              </>
            ) : (
              <>
                <Link href="/ranking">Ranking</Link>
                <Link href="/como-funciona">Cómo funciona</Link>
              </>
            )}
          </nav>
          <div className="header-right">
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="btn btn-icon" aria-label="Discord de FullClear" title="Únete a nuestro Discord">
              <DiscordIcon />
            </a>
            {me ? (
              <>
                <Link href={`/u/${me}`} aria-label="Tu perfil">
                  {player?.avatarfull ? (
                    <img className="avatar" src={player.avatarfull} alt="" />
                  ) : (
                    <span className="avatar">{(player?.personaname ?? "?").slice(0, 1).toUpperCase()}</span>
                  )}
                </Link>
                <Link href="/ajustes" className="btn" style={{ height: 40, padding: "0 12px" }} aria-label="Ajustes" title="Ajustes">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                </Link>
                <form action="/api/auth/logout" method="post">
                  <button className="btn" type="submit" style={{ height: 40 }}>Salir</button>
                </form>
              </>
            ) : (
              <a className="btn btn-gold" href="/api/auth/steam">Entrar con Steam</a>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
