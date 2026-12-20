import { LoadingNote, Sk, SkGameGrid, SkRows, SkStats } from "@/components/Skeleton";

export default function Loading() {
  return (
    <main className="page container" aria-busy="true">
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Sk w={180} h={12} />
        <Sk w="min(520px, 90%)" h={40} />
        <LoadingNote>Leyendo tus juegos y logros en Steam… La primera vez puede tardar unos segundos.</LoadingNote>
      </div>
      <div className="card level-card" style={{ pointerEvents: "none" }}>
        <Sk w={132} h={132} r={66} />
        <div className="level-main">
          <Sk w={160} h={30} />
          <Sk w="100%" h={10} r={999} />
          <Sk w="100%" h={6} r={999} />
        </div>
      </div>
      <SkStats />
      <div className="split">
        <section className="main">
          <Sk w={200} h={22} />
          <SkGameGrid count={3} />
          <Sk w={180} h={22} style={{ marginTop: 16 }} />
          <SkRows count={4} icon={44} />
        </section>
        <aside className="side">
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}><Sk w="60%" h={20} /><Sk h={12} /><Sk w="80%" h={12} /></div>
        </aside>
      </div>
    </main>
  );
}
