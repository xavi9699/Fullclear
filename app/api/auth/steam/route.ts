// Inicio de sesión con Steam (OpenID 2.0). El usuario escribe su contraseña en la web de Steam, nunca aquí.

import { NextResponse, type NextRequest } from "next/server";
import { isDemo } from "@/lib/steam";
import { DEMO_STEAMID } from "@/lib/demo";
import { SESSION_COOKIE, SESSION_MAX_AGE, makeSessionValue } from "@/lib/session";
import { upsertUserOnLogin } from "@/lib/db";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;

  if (isDemo()) {
    await upsertUserOnLogin(DEMO_STEAMID, "Jugador Demo", "");
    const res = NextResponse.redirect(new URL("/inicio", origin));
    res.cookies.set(SESSION_COOKIE, makeSessionValue(DEMO_STEAMID), {
      httpOnly: true, sameSite: "lax", secure: origin.startsWith("https"), path: "/", maxAge: SESSION_MAX_AGE,
    });
    return res;
  }

  const params = new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "checkid_setup",
    "openid.return_to": `${origin}/api/auth/steam/callback`,
    "openid.realm": origin,
    "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
    "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
  });
  return NextResponse.redirect(`https://steamcommunity.com/openid/login?${params}`);
}
