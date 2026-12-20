import Link from "next/link";
import { Logo } from "./Logo";
import { getSessionSteamId } from "@/lib/session";
import { getPlayer, isDemo } from "@/lib/steam";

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
          {me && (
            <nav className="nav" aria-label="Principal">
              <Link href="/inicio">Inicio</Link>
              <Link href="/biblioteca">Biblioteca</Link>
              <Link href={`/u/${me}`}>Mi perfil</Link>
            </nav>
          )}
          <div className="header-right">
            {me ? (
              <>
                <Link href={`/u/${me}`} aria-label="Tu perfil">
                  {player?.avatarfull ? (
                    <img className="avatar" src={player.avatarfull} alt="" />
                  ) : (
                    <span className="avatar">{(player?.personaname ?? "?").slice(0, 1).toUpperCase()}</span>
                  )}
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
