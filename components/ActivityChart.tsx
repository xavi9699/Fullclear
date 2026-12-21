import type { UnlockedRef } from "@/lib/profile";
import { addDays, dayStartUnix, madridDay } from "@/lib/time";
import { num } from "@/lib/format";

const WEEKS = 12;

/** Lunes (AAAA-MM-DD) de la semana de un día dado. */
function mondayOf(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = domingo
  return addDays(day, -((dow + 6) % 7));
}

/** Gráfica de XP conseguida con logros por semana (últimas 12 semanas). */
export function ActivityChart({ unlocked }: { unlocked: UnlockedRef[] }) {
  const thisMonday = mondayOf(madridDay());
  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const start = addDays(thisMonday, -7 * (WEEKS - 1 - i));
    const from = dayStartUnix(start);
    const to = dayStartUnix(addDays(start, 7));
    const items = unlocked.filter((u) => u.unlocktime >= from && u.unlocktime < to);
    return { start, xp: items.reduce((s, u) => s + u.xp, 0), count: items.length };
  });
  const max = Math.max(1, ...weeks.map((w) => w.xp));
  const total = weeks.reduce((s, w) => s + w.xp, 0);
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <section className="card activity" aria-label="Actividad de las últimas 12 semanas">
      <div className="row-between">
        <h2 style={{ fontSize: 20 }}>Actividad</h2>
        <span className="muted" style={{ fontSize: 13 }}>{num(total)} XP en logros en las últimas 12 semanas</span>
      </div>
      <div className="bars" role="list">
        {weeks.map((w, i) => (
          <div key={w.start} className="bar-col" role="listitem" title={`Semana del ${fmt(w.start)}: ${num(w.xp)} XP · ${w.count} logros`}>
            <span className="bar-val">{w.xp > 0 ? num(w.xp) : ""}</span>
            <div className={`chart-bar${i === WEEKS - 1 ? " now" : ""}`} style={{ height: `${Math.max(w.xp > 0 ? 4 : 2, (w.xp / max) * 100)}%` }} />
            <span className="bar-label">{i % 2 === 1 || i === WEEKS - 1 ? fmt(w.start) : ""}</span>
            <span className="sr-only">Semana del {fmt(w.start)}: {num(w.xp)} XP, {w.count} logros</span>
          </div>
        ))}
      </div>
    </section>
  );
}
