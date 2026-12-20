import { LoadingNote, Sk, SkGameGrid, SkStats } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div aria-busy="true">
      <section style={{ borderBottom: "1px solid var(--line-soft)", background: "var(--bg-2)" }}>
        <div className="container" style={{ padding: "40px", display: "flex", flexWrap: "wrap", gap: 32, alignItems: "center" }}>
          <Sk w={132} h={132} r={66} />
          <div style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", gap: 12 }}>
            <Sk w={120} h={12} />
            <Sk w="min(360px, 80%)" h={40} />
            <Sk w={140} h={13} />
          </div>
        </div>
      </section>
      <main className="page container">
        <LoadingNote>Analizando el perfil en Steam…</LoadingNote>
        <SkStats count={5} />
        <SkGameGrid count={8} />
      </main>
    </div>
  );
}
