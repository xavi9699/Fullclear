import { redirect } from "next/navigation";
import { getSessionSteamId } from "@/lib/session";
import { getProfile } from "@/lib/profile";
import { LibraryGrid } from "@/components/LibraryGrid";
import { PrivateNotice } from "@/components/PrivateNotice";
import { EmptyNotice } from "@/components/EmptyNotice";

export const metadata = { title: "Biblioteca" };
export const maxDuration = 60;

export default async function Biblioteca() {
  const me = await getSessionSteamId();
  if (!me) redirect("/");
  const profile = await getProfile(me);
  if (!profile) return <main className="page container"><p className="notice">No hemos podido leer tu biblioteca. Inténtalo de nuevo en unos minutos.</p></main>;

  return (
    <main className="page container">
      <div className="row-between">
        <h1 style={{ fontSize: 34 }}>Biblioteca</h1>
        <span className="muted" style={{ fontSize: 14 }}>{profile.games.length} juegos con logros</span>
      </div>
      {profile.isPrivate ? (
        <PrivateNotice name={profile.player.personaname} />
      ) : profile.games.length === 0 && profile.ownedCount > 0 ? (
        <EmptyNotice owned={profile.ownedCount} />
      ) : (
        <LibraryGrid games={profile.games} />
      )}
    </main>
  );
}
