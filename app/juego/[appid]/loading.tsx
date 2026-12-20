import { LoadingNote, Sk, SkRows } from "@/components/Skeleton";

export default function Loading() {
  return (
    <main className="page container" style={{ gap: 28 }} aria-busy="true">
      <Sk w={200} h={12} />
      <section className="card" style={{ padding: 0, overflow: "hidden", display: "flex", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 360px" }}><Sk w="100%" h="auto" r={0} style={{ aspectRatio: "460 / 215", display: "block" }} /></div>
        <div style={{ flex: "2 1 480px", padding: 28, display: "flex", flexDirection: "column", gap: 16, justifyContent: "center" }}>
          <Sk w="60%" h={34} />
          <Sk w="30%" h={13} />
          <Sk w="100%" h={8} r={999} />
          <Sk w="70%" h={12} />
        </div>
      </section>
      <LoadingNote>Cargando los logros, sus iconos y su rareza…</LoadingNote>
      <div className="split">
        <section className="main"><SkRows count={7} /></section>
        <aside className="side"><div className="card" style={{ display: "flex", flexDirection: "column", gap: 14 }}><Sk w="50%" h={20} />{[1, 2, 3, 4].map((i) => <Sk key={i} h={6} r={999} />)}</div></aside>
      </div>
    </main>
  );
}
