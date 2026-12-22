import { DISCORD_URL } from "@/lib/site";
import { DiscordIcon } from "./DiscordIcon";

/** Invitación al servidor de Discord de FullClear. */
export function DiscordCard({ compact = false }: { compact?: boolean }) {
  return (
    <section className={`card discord-card${compact ? " compact" : ""}`} aria-label="Comunidad en Discord">
      <span className="discord-badge" aria-hidden="true"><DiscordIcon size={compact ? 22 : 28} /></span>
      <div style={{ flex: "1 1 260px", minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
        <h2 style={{ fontSize: compact ? 17 : 20 }}>Únete a la comunidad en Discord</h2>
        <p className="muted" style={{ fontSize: 14, margin: 0 }}>
          Allí anunciamos los eventos de XP especiales antes que en ningún sitio. Y hay ayuda con los logros difíciles y gente con la que cazarlos.
        </p>
      </div>
      <a className="btn btn-discord" href={DISCORD_URL} target="_blank" rel="noopener noreferrer">
        <DiscordIcon size={16} /> Entrar al Discord
      </a>
    </section>
  );
}
