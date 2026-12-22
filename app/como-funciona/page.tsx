import Link from "next/link";
import type { Metadata } from "next";
import { RANKS, TIERS, TIER_ORDER } from "@/lib/xp";

export const metadata: Metadata = {
  title: "Cómo funciona",
  description: "Cómo se calcula la experiencia en FullClear: XP por rareza de cada logro, niveles, rangos, prestigio, misiones diarias y rachas.",
};

const RANGES: Record<string, string> = {
  legendario: "menos del 1 %",
  epico: "del 1 al 5 %",
  raro: "del 5 al 20 %",
  pocoComun: "del 20 al 50 %",
  comun: "más del 50 %",
};

export default function ComoFunciona() {
  return (
    <main className="page container">
      <article className="prose" style={{ maxWidth: 820 }}>
        <p className="lbl" style={{ color: "var(--gold)" }}>Guía</p>
        <h1 style={{ fontSize: 38 }}>Cómo funciona FullClear</h1>
        <p>
          FullClear lee tus logros de Steam y los convierte en experiencia (XP). Cuanto más raro es un logro, más XP da. Con la XP
          subes de nivel, de rango y, cada 100 niveles, de prestigio.
        </p>

        <h2>Logros verificados y marcados a mano</h2>
        <ul>
          <li><b>Verificados</b>: los que Steam confirma, con la fecha real en que los conseguiste. Son los únicos que dan XP.</li>
          <li>
            <b>Marcados a mano</b>: puedes tachar un logro tú mismo para llevar la cuenta, pero no da XP. Cuando Steam lo confirme,
            pasará a verificado solo.
          </li>
        </ul>

        <h2>XP por rareza</h2>
        <p>La rareza sale del porcentaje de jugadores de Steam que tienen cada logro.</p>
        <div className="card" style={{ padding: "6px 20px" }}>
          {TIER_ORDER.map((k) => (
            <div key={k} className="row-between" style={{ padding: "10px 0", borderBottom: k === "comun" ? 0 : "1px solid var(--line)", alignItems: "center" }}>
              <span className="chip" style={{ color: TIERS[k].color }}>{TIERS[k].label}</span>
              <span className="muted" style={{ flex: 1, padding: "0 16px" }}>{RANGES[k]} de los jugadores</span>
              <b style={{ color: "var(--text-strong)" }}>{TIERS[k].xp} XP</b>
            </div>
          ))}
        </div>
        <p>Además, al completar un juego al 100 % ganas un <b>25 % extra</b> de toda la XP de sus logros.</p>

        <h2>Misiones diarias y rachas</h2>
        <ul>
          <li>Cada día tienes <b>tres misiones</b>: una fácil, una media y una difícil, como «consigue 3 logros» o «consigue un logro raro».</li>
          <li>Solo cuentan los logros conseguidos ese día según Steam. Las misiones se renuevan a medianoche, hora de España.</li>
          <li>Cada misión cumplida da XP extra, que suma a tu nivel: de 25 XP las fáciles a 175 XP las más difíciles.</li>
          <li>
            <b>Eventos de XP</b>: de vez en cuando hay eventos especiales en los que las misiones dan el doble (o más) de XP. Se
            anuncian en la web, en redes y en Discord unos días antes.
          </li>
          <li>
            Si completas las tres, mantienes la <b>racha</b>. Cada día seguido aumenta un 10 % la XP de las misiones, hasta ×1,5.
            Si un día no las completas, la racha vuelve a empezar. La racha y los eventos se suman: con racha máxima en un evento de XP doble, las misiones dan el triple.
          </li>
          <li>Si acabas de conseguir un logro y no aparece, pulsa «Comprobar ahora». Se puede hacer una vez por minuto.</li>
        </ul>

        <h2>Niveles, rangos y prestigio</h2>
        <p>Cada nivel cuesta un poco más de XP que el anterior. Según tu nivel tienes un rango:</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {RANKS.map((r) => (
            <span key={r.name} className="chip" style={{ color: r.from >= 100 ? "var(--gold)" : "var(--link)", borderColor: "var(--line)" }}>
              {r.name} · nivel {r.from}
            </span>
          ))}
        </div>
        <p>
          Al llegar al <b>nivel 100</b> subes de <b>prestigio</b>: tu nivel vuelve a 1, conservas toda tu XP y ganas el emblema de
          Prestigio I, II, III…
        </p>

        <h2>Tu vitrina</h2>
        <ul>
          <li>Pulsa la estrella ☆ de un logro conseguido para destacarlo en tu perfil (hasta 6).</li>
          <li>Pulsa «Fijar en mi vitrina» en un juego para que salga el primero en tu perfil (hasta 8).</li>
          <li>Comparte tu perfil: al pegar el enlace en Discord, WhatsApp o X aparece tu tarjeta con tu nivel y tus mejores logros.</li>
        </ul>

        <h2>Requisito: perfil público</h2>
        <p>
          Para que FullClear pueda leer tus logros, en Steam ve a <b>Perfil › Editar perfil › Configuración de privacidad</b> y pon
          en Público «Mi perfil» y «Detalles de juego». Tienes una <Link href="/perfil-privado">guía paso a paso</Link>, y más
          información en <Link href="/privacidad">Privacidad</Link>.
        </p>

        <h2>La primera vez que entras</h2>
        <p>
          Si tienes muchos juegos, FullClear analiza tu biblioteca por tandas: primero los que has jugado hace poco y los más jugados.
          Verás una barra de progreso y tu nivel irá subiendo solo mientras tengas la página abierta. Después, en cada visita solo
          se vuelven a leer los juegos que has jugado.
        </p>
      </article>
    </main>
  );
}
