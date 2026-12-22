import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSessionSteamId } from "@/lib/session";
import { isAdmin } from "@/lib/admin";
import { listFeedback } from "@/lib/db";
import { FeedbackAdmin } from "@/components/FeedbackAdmin";

export const metadata: Metadata = { title: "Sugerencias", robots: { index: false } };

export default async function AdminSugerencias() {
  const me = await getSessionSteamId();
  if (!isAdmin(me)) notFound();
  const items = await listFeedback();
  const open = items.filter((f) => !f.done).length;
  return (
    <main className="page container" style={{ maxWidth: 900 }}>
      <div>
        <p className="lbl" style={{ color: "var(--gold)" }}>Administración</p>
        <h1 style={{ fontSize: 34 }}>Sugerencias y fallos</h1>
        <p className="muted" style={{ marginTop: 6 }}>{open} sin atender · {items.length} en total</p>
      </div>
      <FeedbackAdmin items={items} />
    </main>
  );
}
