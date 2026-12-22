import Link from "next/link";
import { PrivacyGuide } from "@/components/PrivacyGuide";
import { getSessionSteamId } from "@/lib/session";
import { DISCORD_URL } from "@/lib/site";

export const metadata = {
  title: "Cómo poner tu perfil de Steam en público",
  description: "Guía paso a paso para hacer públicos tu perfil y tus detalles de juego en Steam y ver tus logros en FullClear.",
};

export default async function PerfilPrivado() {
  const me = await getSessionSteamId();
  return (
    <main className="page container" style={{ maxWidth: 820 }}>
      <header style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <p className="lbl" style={{ color: "var(--gold)" }}>Ayuda</p>
        <h1 style={{ fontSize: 34 }}>Cómo poner tu perfil de Steam en público</h1>
        <p className="muted">
          FullClear lee tus logros a través de Steam, y Steam solo los comparte si tu perfil y tus «Detalles de juego» son públicos.
        </p>
      </header>
      <PrivacyGuide reason="private" check={Boolean(me)} />
      <p className="muted" style={{ fontSize: 14 }}>
        {me ? (
          <>Cuando lo tengas, ve a tu <Link href="/inicio">inicio</Link> para ver tus logros.</>
        ) : (
          <>Cuando lo tengas, <a href="/api/auth/steam">entra con Steam</a> y verás tus logros al momento.</>
        )}{" "}
        ¿Sigue sin funcionar? Pregunta en <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer">nuestro Discord</a> o usa el botón de sugerencias de abajo.
      </p>
    </main>
  );
}
