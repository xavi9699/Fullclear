import type { MetadataRoute } from "next";
import { listKnownGames } from "@/lib/db";
import { siteUrl } from "@/lib/site";

// Mapa del sitio para Google: páginas públicas y las páginas de logros de los juegos que tienen nuestros usuarios.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await siteUrl();
  const games = await listKnownGames(5000);
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/ranking`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/como-funciona`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/perfil-privado`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/privacidad`, changeFrequency: "yearly", priority: 0.2 },
    ...games.map((appid) => ({ url: `${base}/juego/${appid}`, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
