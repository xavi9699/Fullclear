import type { Metadata } from "next";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { Header } from "@/components/Header";
import { AchievementRain, RainToggle } from "@/components/AchievementRain";
import { FeedbackButton } from "@/components/FeedbackButton";
import { getSessionSteamId } from "@/lib/session";
import { getUser } from "@/lib/db";
import { DISCORD_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  title: { default: "FullClear", template: "%s · FullClear" },
  description: "Tu caza de logros de Steam, al 100 %. Progreso, rareza, niveles y prestigio.",
  icons: { icon: "/icon.svg" },
  openGraph: { siteName: "FullClear", locale: "es_ES", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const me = await getSessionSteamId();
  const rainPref = me ? ((await getUser(me))?.rain ?? null) : null;
  return (
    <html lang="es-ES">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=Inter:wght@400;500;600&display=swap"
        />
      </head>
      <body>
        <AchievementRain accountPref={rainPref} />
        <div className="shell">
          <Header />
          {children}
          <footer className="site-footer">
            <div className="container">
              <span>FullClear v0.4 · No está afiliado a Valve ni a Steam.</span>
              <span style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
                <FeedbackButton />
                <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer">Discord</a>
                <a href="/como-funciona">Cómo funciona</a>
                <a href="/privacidad">Privacidad y aviso legal</a>
                <RainToggle accountPref={rainPref} loggedIn={Boolean(me)} />
              </span>
              <span>Datos de logros proporcionados por la API web de Steam.</span>
            </div>
          </footer>
        </div>
        <Analytics />
      </body>
    </html>
  );
}
