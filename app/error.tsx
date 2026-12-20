"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { LogoMark } from "@/components/Logo";

/**
 * Página de error amable: se muestra si Steam no responde o algo falla al cargar.
 * (En producción Next.js oculta el mensaje original del error, por eso el texto es general.)
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();

  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <main className="page container">
      <section className="card" style={{ maxWidth: 620, margin: "40px auto 0", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 16, padding: "40px 32px" }}>
        <LogoMark size={56} accent="#9AA3B2" />
        <h1 style={{ fontSize: 28 }}>No hemos podido cargar esta página</h1>
        <p className="muted" style={{ maxWidth: 470 }}>
          Lo más probable es que los servidores de Steam estén caídos o vayan muy lentos, así que no hemos podido leer los
          logros. Suele arreglarse en unos minutos.
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          <button type="button" className="btn btn-gold" onClick={retry}>Reintentar</button>
          <Link className="btn" href="/">Ir a la portada</Link>
        </div>
        {error.digest && <p className="muted" style={{ fontSize: 12 }}>Código de error: {error.digest}</p>}
      </section>
    </main>
  );
}
