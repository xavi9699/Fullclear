import { redirect } from "next/navigation";
import Link from "next/link";
import { resolveSteamId } from "@/lib/steam";

export const metadata = { title: "Buscar perfil" };

export default async function Buscar({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const id = await resolveSteamId(q);
  if (id) redirect(`/u/${id}`);
  return (
    <main className="page container">
      <div className="card" style={{ maxWidth: 640, display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 style={{ fontSize: 26 }}>No hemos encontrado ese perfil</h1>
        <p className="muted">Comprueba el enlace. Debe parecerse a <b>steamcommunity.com/id/nombre</b> o <b>steamcommunity.com/profiles/7656119…</b></p>
        <Link href="/" className="btn" style={{ alignSelf: "flex-start" }}>Volver</Link>
      </div>
    </main>
  );
}
