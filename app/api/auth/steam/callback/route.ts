// Steam nos devuelve aquí al usuario. Comprobamos con Steam que la respuesta es auténtica.

import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, SESSION_MAX_AGE, makeSessionValue } from "@/lib/session";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const q = req.nextUrl.searchParams;
  const fail = () => NextResponse.redirect(new URL("/?error=login", origin));

  if (q.get("openid.mode") !== "id_res") return fail();
  const returnTo = q.get("openid.return_to") ?? "";
  if (!returnTo.startsWith(`${origin}/api/auth/steam/callback`)) return fail();

  const claimed = q.get("openid.claimed_id") ?? "";
  const match = claimed.match(/^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/);
  if (!match) return fail();

  const body = new URLSearchParams();
  q.forEach((v, k) => {
    if (k.startsWith("openid.")) body.set(k, v);
  });
  body.set("openid.mode", "check_authentication");

  try {
    const res = await fetch("https://steamcommunity.com/openid/login", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
    });
    const text = await res.text();
    if (!/is_valid\s*:\s*true/.test(text)) return fail();
  } catch {
    return fail();
  }

  const out = NextResponse.redirect(new URL("/inicio", origin));
  out.cookies.set(SESSION_COOKIE, makeSessionValue(match[1]), {
    httpOnly: true, sameSite: "lax", secure: origin.startsWith("https"), path: "/", maxAge: SESSION_MAX_AGE,
  });
  return out;
}
