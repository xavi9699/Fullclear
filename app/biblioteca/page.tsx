import { redirect } from "next/navigation";
import { after } from "next/server";
import { recordStats } from "@/lib/snapshot";
import { getSessionSteamId } from "@/lib/session";
import { getProfile } from "@/lib/profile";
import { SteamUnavailableError } from "@/lib/steam";
import { LibraryGrid } from "@/components/LibraryGrid";
import { PrivateNotice } from "@/components/PrivateNotice";
import { EmptyNotice } from "@/components/EmptyNotice";

export const metadata = { title: "Biblioteca" };
export const maxDuration = 60;

export default async function Biblioteca() {
  const me = await getSessionSteamId();
  if (!me) redirect("/");
  const profile = await getProfile(me);
  if (!profile) throw new SteamUnavailableError();
  // Guarda el resumen en la base de datos después de enviar la página (no retrasa la carga).
  after(() => recordStats(profile, true));

  return (
    <main className="page container">
      <div className="row-between">
        <h1 style={{ fontSize: 34 }}>Biblioteca</h1>
        <span className="muted" style={{ fontSize: 14 }}>{profile.games.length} juegos con logros</span>
      </div>
      {profile.incomplete && (
        <p className="notice" role="status">Steam va lento ahora mismo y algunos juegos no se han podido leer. Recarga la página en un momento para completar los datos.</p>
      )}
      {profile.isPrivate ? (
        <PrivateNotice name={profile.player.personaname} own={true} />
      ) : profile.games.length === 0 && profile.ownedCount > 0 ? (
        <EmptyNotice owned={profile.ownedCount} own={true} />
      ) : (
        <LibraryGrid games={profile.games} />
      )}
    </main>
  );
}
