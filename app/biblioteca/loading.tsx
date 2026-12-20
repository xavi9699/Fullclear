import { LoadingNote, Sk, SkGameGrid } from "@/components/Skeleton";

export default function Loading() {
  return (
    <main className="page container" aria-busy="true">
      <div className="row-between">
        <h1 style={{ fontSize: 34 }}>Biblioteca</h1>
        <Sk w={140} h={14} />
      </div>
      <LoadingNote>Cargando tu biblioteca desde Steam…</LoadingNote>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {[90, 120, 120, 110].map((w, i) => <Sk key={i} w={w} h={36} r={999} />)}
      </div>
      <SkGameGrid count={12} />
    </main>
  );
}
