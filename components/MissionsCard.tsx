import type { MissionsView } from "@/lib/missions";
import { secondsToMidnight } from "@/lib/time";
import { num } from "@/lib/format";
import { CheckMissions } from "./CheckMissions";

const DIFF = {
  facil: { label: "Fácil", color: "#5FB37D" },
  media: { label: "Media", color: "#5B9BE0" },
  dificil: { label: "Difícil", color: "#A77BE6" },
} as const;

function untilReset(): string {
  const s = secondsToMidnight();
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

const Flame = ({ lit }: { lit: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill={lit ? "rgba(224,137,79,.25)" : "none"} stroke={lit ? "#E0894F" : "#5A6270"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 2 1 3 2 3 4" />
  </svg>
);

const Check = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
);

export function MissionsCard({ view }: { view: MissionsView }) {
  const doneCount = view.missions.filter((m) => m.done).length;
  const allDone = doneCount === view.missions.length;
  const mult = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(view.streakMultiplier);

  return (
    <section className="card missions" aria-label="Misiones diarias">
      <div className="missions-head">
        <div>
          <p className="lbl" style={{ color: "var(--gold)" }}>Misiones diarias · {doneCount} de {view.missions.length}</p>
          <h2 style={{ fontSize: 24, marginTop: 4 }}>{allDone ? "¡Día completado!" : "Tus misiones de hoy"}</h2>
          <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>Se renuevan en {untilReset()} · los logros cuentan con la fecha en que Steam los registra</p>
        </div>
        <div className="streak">
          <Flame lit={view.streak > 0} />
          <div>
            <div className="streak-num">{view.streak} {view.streak === 1 ? "día" : "días"}</div>
            <div className="muted" style={{ fontSize: 12 }}>
              de racha · XP ×{mult}{view.weekend ? " ×2" : ""}{view.bestStreak > view.streak ? ` · récord ${view.bestStreak}` : ""}
            </div>
          </div>
        </div>
      </div>

      {view.weekend && (
        <p className="weekend-banner">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 2 3 14h9l-1 8 10-12h-9z" /></svg>
          <span><b>¡Fin de semana de XP doble!</b> Las misiones de hoy dan el doble de XP{view.streakMultiplier > 1 ? `, y además se suma tu racha (×${mult})` : ""}.</span>
        </p>
      )}

      {view.newlyAwarded > 0 && (
        <p className="mission-toast" role="status">+{num(view.newlyAwarded)} XP de misiones conseguida{allDone ? ` · ¡racha de ${view.streak} ${view.streak === 1 ? "día" : "días"}!` : ""}</p>
      )}

      <div className="missions-grid">
        {view.missions.map((m) => {
          const d = DIFF[m.difficulty];
          const pctDone = (m.progress / m.target) * 100;
          return (
            <div key={m.id} className={`mission${m.done ? " done" : ""}`}>
              <div className="row-between" style={{ alignItems: "center" }}>
                <span className="chip" style={{ color: d.color }}>{d.label}</span>
                <span className="mission-xp">{m.done ? <><Check /> +{num(m.reward)} XP</> : `+${num(m.reward)} XP`}</span>
              </div>
              <p className="mission-title">{m.title}</p>
              <div className="track"><div style={{ width: `${pctDone}%`, background: m.done ? "var(--green)" : d.color }} /></div>
              <span className="muted" style={{ fontSize: 12 }}>{m.done ? "Completada" : `${m.progress} / ${m.target}`}</span>
            </div>
          );
        })}
      </div>

      <div className="row-between" style={{ alignItems: "center" }}>
        <p className="muted" style={{ fontSize: 13, maxWidth: 640 }}>
          {view.persistent
            ? <>Completa las tres cada día para mantener la racha: cada día seguido suma un 10 % más de XP en las misiones, hasta ×1,5. Los sábados y domingos, XP doble. <a href="/como-funciona" style={{ color: "var(--gold)" }}>¿Cómo funciona?</a></>
            : "Las misiones aún no dan XP porque la base de datos no está disponible."}
        </p>
        <CheckMissions />
      </div>
    </section>
  );
}
