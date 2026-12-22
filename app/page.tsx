import { redirect } from "next/navigation";
import { getSessionSteamId } from "@/lib/session";
import { LogoMark } from "@/components/Logo";
import { countUsers, getActiveEvent, getUpcomingEvent } from "@/lib/db";
import { madridDay } from "@/lib/time";
import { eventDates, eventEnds, fmtMult } from "@/lib/events";
import { num } from "@/lib/format";
import { DiscordCard } from "@/components/DiscordCard";

export default async function Landing({ searchParams }: { searchParams: Promise<{ error?: string; borrado?: string }> }) {
  if (await getSessionSteamId()) redirect("/inicio");
  const { error, borrado } = await searchParams;
  const hunters = await countUsers();
  const today = madridDay();
  const active = await getActiveEvent(today);
  const upcoming = active ? null : await getUpcomingEvent(today, 7);

  return (
    <main className="page container" style={{ gap: 48 }}>
      {borrado === "1" && (
        <p className="notice" role="status">Hemos borrado tus datos de FullClear y cerrado tu sesión. Puedes volver cuando quieras.</p>
      )}
      {error === "login" && (
        <p className="notice" role="alert">No se pudo completar el inicio de sesión con Steam. Inténtalo de nuevo.</p>
      )}
      {(active || upcoming) && (
        <p className="weekend-banner" role="status" style={{ justifyContent: "center", textAlign: "center" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 2 3 14h9l-1 8 10-12h-9z" /></svg>
          {active ? (
            <span><b>¡{active.name}!</b> Las misiones dan {fmtMult(active.multiplier)} de XP {eventEnds(active)}. Entra y aprovéchalo.</span>
          ) : upcoming ? (
            <span><b>Próximo evento: {upcoming.name}.</b> Misiones a {fmtMult(upcoming.multiplier)} de XP {eventDates(upcoming)}.</span>
          ) : null}
        </p>
      )}
      <section style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 22, padding: "48px 0 16px" }}>
        <LogoMark size={84} />
        <h1 style={{ fontSize: "clamp(36px, 6vw, 60px)", maxWidth: 820 }}>Tu caza de logros de Steam, hasta el 100 %.</h1>
        <p className="muted" style={{ fontSize: 18, maxWidth: 620 }}>
          Sigue tu progreso en cada juego, gana experiencia según la rareza de cada logro, sube de nivel y presume de vitrina.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center", marginTop: 6 }}>
          <a className="btn btn-gold" href="/api/auth/steam" style={{ height: 50, padding: "0 24px", fontSize: 15 }}>Entrar con Steam</a>
        </div>
        {hunters !== null && hunters >= 10 && (
          <p className="hunters" role="status">
            <span className="loading-dot" aria-hidden="true" />
            Ya somos <b>{num(hunters)} cazadores</b> en FullClear
          </p>
        )}
        <p className="muted" style={{ fontSize: 13, maxWidth: 560 }}>
          El inicio de sesión se hace en la web oficial de Steam. FullClear nunca ve tu contraseña: solo recibe tu identificador público.
        </p>
      </section>

      <section className="card" style={{ maxWidth: 720, width: "100%", margin: "0 auto", display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 style={{ fontSize: 20 }}>¿Solo quieres echar un vistazo?</h2>
        <p className="muted" style={{ fontSize: 14 }}>Pega el enlace de cualquier perfil público de Steam y mira su progreso sin iniciar sesión.</p>
        <form action="/buscar" method="get" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <label htmlFor="q" className="sr-only">Enlace o identificador del perfil de Steam</label>
          <input id="q" name="q" className="input" style={{ flex: "1 1 320px" }} placeholder="https://steamcommunity.com/id/tunombre" required />
          <button className="btn" type="submit">Ver progreso</button>
        </form>
      </section>

      <p style={{ textAlign: "center", marginTop: -24 }}>
        <a href="/como-funciona" style={{ color: "var(--gold)", fontWeight: 600 }}>Descubre cómo funciona FullClear →</a>
      </p>

      <section className="stats" aria-label="Qué ofrece FullClear">
        <div className="card"><h3 style={{ fontSize: 17 }}>Logros verificados</h3><p className="muted" style={{ fontSize: 14, marginTop: 8 }}>Se sincronizan desde Steam con su fecha real. Solo estos dan experiencia.</p></div>
        <div className="card"><h3 style={{ fontSize: 17 }}>XP por rareza</h3><p className="muted" style={{ fontSize: 14, marginTop: 8 }}>De 10 XP un logro común a 400 XP uno legendario, que tiene menos del 1 % de jugadores.</p></div>
        <div className="card"><h3 style={{ fontSize: 17 }}>Niveles y prestigio</h3><p className="muted" style={{ fontSize: 14, marginTop: 8 }}>Llega al nivel 100 y sube de prestigio. Cada juego al 100 % suma un 25 % extra.</p></div>
      </section>

      <DiscordCard />
    </main>
  );
}
