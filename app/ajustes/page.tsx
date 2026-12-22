import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSessionSteamId } from "@/lib/session";
import { ensureUser, getFeatured, getPinned, getUser, hasDb, MAX_FEATURED, MAX_PINNED } from "@/lib/db";
import { getGlobalPercents, getOwnedGames, getPlayer, getSchema } from "@/lib/steam";
import { SettingsPanel, type FeaturedItem } from "@/components/SettingsPanel";
import { DeleteData } from "@/components/DeleteData";
import { isAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Ajustes" };

export default async function Ajustes() {
  const me = await getSessionSteamId();
  if (!me) redirect("/");

  if (!hasDb()) {
    return (
      <main className="page container">
        <h1 style={{ fontSize: 34 }}>Ajustes</h1>
        <p className="notice">Los ajustes no están disponibles ahora mismo porque la base de datos no está configurada.</p>
      </main>
    );
  }

  let user = await getUser(me);
  if (!user) {
    const player = await getPlayer(me).catch(() => null);
    await ensureUser(me, player?.personaname ?? me, player?.avatarfull ?? "");
    user = await getUser(me);
  }

  const [picks, pinnedIds, owned] = await Promise.all([getFeatured(me), getPinned(me), getOwnedGames(me).catch(() => [])]);
  const gameName = (appid: number) => owned.find((g) => g.appid === appid)?.name ?? `Juego ${appid}`;

  const featured: FeaturedItem[] = await Promise.all(
    picks.map(async (f) => {
      const [schema, percents] = await Promise.all([getSchema(f.appid), getGlobalPercents(f.appid)]);
      const a = schema?.find((x) => x.name === f.apiname);
      return {
        appid: f.appid,
        apiname: f.apiname,
        name: a?.displayName ?? f.apiname,
        gameName: gameName(f.appid),
        icon: a?.icon ?? "",
        percent: percents[f.apiname] ?? null,
      };
    }),
  );

  return (
    <main className="page container" style={{ maxWidth: 860 }}>
      <div>
        <h1 style={{ fontSize: 34 }}>Ajustes</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          Personaliza tu perfil de FullClear. <Link href={`/u/${me}`} style={{ color: "var(--gold)" }}>Ver mi perfil</Link>
        </p>
      </div>
      <SettingsPanel
        steamid={me}
        inRanking={!(user?.hide_in_ranking ?? false)}
        rain={user?.rain ?? true}
        featured={featured}
        pinned={pinnedIds.map((appid) => ({ appid, name: gameName(appid) }))}
        maxFeatured={MAX_FEATURED}
        maxPinned={MAX_PINNED}
      />
      {isAdmin(me) && (
        <section className="card settings-card" style={{ borderColor: "#6e5a33" }}>
          <h2 style={{ fontSize: 20 }}>Administración</h2>
          <Link href="/admin/eventos" className="strong">Eventos de XP →</Link>
          <Link href="/admin/sugerencias" className="strong">Sugerencias y fallos →</Link>
        </section>
      )}
      <section className="card settings-card">
        <h2 style={{ fontSize: 20 }}>Tus datos</h2>
        <p className="muted" style={{ fontSize: 14 }}>
          Puedes borrar tu cuenta de FullClear cuando quieras: se eliminan tus estadísticas guardadas, misiones, rachas, destacados
          y logros marcados a mano. Tu cuenta de Steam no se toca. Más información en{" "}
          <Link href="/privacidad" style={{ color: "var(--gold)" }}>Privacidad</Link>.
        </p>
        <DeleteData />
      </section>
    </main>
  );
}
