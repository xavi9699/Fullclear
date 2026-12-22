import { headers } from "next/headers";

/** Dirección pública de la web (https://…), para el mapa del sitio y los buscadores. */
export async function siteUrl(): Promise<string> {
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (prod) return `https://${prod}`;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Invitación permanente al servidor de Discord de FullClear (se puede cambiar con NEXT_PUBLIC_DISCORD_URL). */
export const DISCORD_URL = process.env.NEXT_PUBLIC_DISCORD_URL || "https://discord.gg/fV4vPvaPn2";
