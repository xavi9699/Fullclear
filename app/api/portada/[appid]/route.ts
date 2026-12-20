// Devuelve (redirigiendo) la portada exacta de un juego, preguntando a la tienda de Steam.
// Se usa solo cuando la dirección normal de la portada no funciona.

import { NextResponse } from "next/server";

type Details = Record<string, { success: boolean; data?: { header_image?: string } }>;

export async function GET(_req: Request, { params }: { params: Promise<{ appid: string }> }) {
  const { appid } = await params;
  if (!/^\d{1,10}$/.test(appid)) return new NextResponse(null, { status: 400 });

  let url: string | undefined;
  try {
    const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&filters=basic&l=spanish`, {
      next: { revalidate: 60 * 60 * 24 * 7 },
    });
    if (res.ok) url = ((await res.json()) as Details)?.[appid]?.data?.header_image;
  } catch {}

  if (!url) url = `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`;
  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" } });
}
