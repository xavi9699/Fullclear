import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSessionSteamId } from "@/lib/session";
import { isAdmin } from "@/lib/admin";
import { hasDb, listEvents } from "@/lib/db";
import { madridDay } from "@/lib/time";
import { EventAdmin } from "@/components/EventAdmin";

export const metadata: Metadata = { title: "Eventos de XP", robots: { index: false } };

export default async function AdminEventos() {
  const me = await getSessionSteamId();
  if (!isAdmin(me)) notFound(); // para cualquier otra persona, esta página no existe
  if (!hasDb()) return <main className="page container"><p className="notice">Hace falta la base de datos para programar eventos.</p></main>;
  const events = await listEvents();
  return (
    <main className="page container" style={{ maxWidth: 860 }}>
      <div>
        <p className="lbl" style={{ color: "var(--gold)" }}>Administración</p>
        <h1 style={{ fontSize: 34 }}>Eventos de XP</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          Durante un evento, la XP de las misiones diarias se multiplica. Los logros siguen valiendo lo mismo.
        </p>
      </div>
      <EventAdmin events={events} today={madridDay()} />
    </main>
  );
}
