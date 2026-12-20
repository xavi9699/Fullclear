import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page container">
      <div className="card" style={{ maxWidth: 560, display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 style={{ fontSize: 28 }}>No encontramos esta página</h1>
        <p className="muted">Puede que el perfil no exista o que el enlace esté mal escrito.</p>
        <Link className="btn" href="/" style={{ alignSelf: "flex-start" }}>Volver al inicio</Link>
      </div>
    </main>
  );
}
