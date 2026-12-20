import { LEVELS_PER_PRESTIGE, rankFor, roman, type LevelInfo } from "@/lib/xp";
import { num } from "@/lib/format";

/** Tarjeta principal de nivel: emblema, rango, XP al siguiente nivel y camino al prestigio. */
export function LevelCard({ level, recentXp, recentCount }: { level: LevelInfo; recentXp: number; recentCount: number }) {
  const pct = Math.min(100, (level.xpIntoLevel / level.xpNeeded) * 100);
  const prestigePct = (level.level / LEVELS_PER_PRESTIGE) * 100;
  const nextPrestige = level.prestige + 1;
  const rank = rankFor(level.level);
  const r = 52;
  const c = 2 * Math.PI * r;

  return (
    <section className="card level-card" aria-label="Tu nivel">
      <div className="level-emblem">
        <svg width="132" height="132" viewBox="0 0 132 132" aria-hidden="true">
          <defs>
            <linearGradient id="lvl-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#F1D79A" />
              <stop offset="1" stopColor="#B88A3E" />
            </linearGradient>
          </defs>
          <circle cx="66" cy="66" r={r} fill="none" stroke="#252C38" strokeWidth="7" />
          <circle className="lvl-arc" cx="66" cy="66" r={r} fill="none" stroke="url(#lvl-gold)" strokeWidth="7" strokeLinecap="round"
            strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 66 66)" />
        </svg>
        <div className="level-core">
          <span className="level-num">{level.level}</span>
          <span className="lbl" style={{ fontSize: 10 }}>Nivel</span>
        </div>
        <span className="level-prestige" title={level.prestige > 0 ? `Prestigio ${roman(level.prestige)}` : "Sin prestigio todavía"}>
          {level.prestige > 0 ? `Prestigio ${roman(level.prestige)}` : "Prestigio 0"}
        </span>
      </div>

      <div className="level-main">
        <div>
          <p className="lbl" style={{ color: "var(--gold)" }}>Rango</p>
          <h2 className="level-rank">{rank.current}</h2>
          <p className="muted" style={{ fontSize: 13, marginTop: 2 }}>
            {rank.next ? `Siguiente rango: ${rank.next.name} en el nivel ${rank.next.level}` : "Has alcanzado el rango máximo de este prestigio"}
          </p>
        </div>

        <div className="level-block">
          <div className="row-between" style={{ fontSize: 13 }}>
            <span className="strong">Hacia el nivel {level.level + 1}</span>
            <span className="muted">{num(level.xpIntoLevel)} / {num(level.xpNeeded)} XP</span>
          </div>
          <div className="track xp-track"><div style={{ width: `${pct}%` }} /></div>
          <span className="muted" style={{ fontSize: 12 }}>Faltan {num(level.xpNeeded - level.xpIntoLevel)} XP</span>
        </div>

        <div className="level-block">
          <div className="row-between" style={{ fontSize: 13 }}>
            <span className="strong">Camino al Prestigio {roman(nextPrestige)}</span>
            <span className="muted">Nivel {level.level} / {LEVELS_PER_PRESTIGE}</span>
          </div>
          <div className="prestige-track">
            <div className="prestige-fill" style={{ width: `${prestigePct}%` }} />
            {[25, 50, 75].map((m) => (
              <span key={m} className={`prestige-tick${level.level >= m ? " reached" : ""}`} style={{ left: `${m}%` }} />
            ))}
            <span className="prestige-goal" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" /><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" /></svg>
            </span>
          </div>
          <span className="muted" style={{ fontSize: 12 }}>
            Cada 100 niveles subes de prestigio: tu nivel vuelve a 1 y ganas el emblema de Prestigio {roman(nextPrestige)}.
          </span>
        </div>
      </div>

      <div className="level-side">
        <div>
          <p className="lbl">XP total</p>
          <p className="level-stat">{num(level.totalXp)}</p>
        </div>
        <div>
          <p className="lbl">Últimas 24 h</p>
          <p className="level-stat" style={{ color: recentXp > 0 ? "var(--green)" : "var(--text-strong)" }}>+{num(recentXp)} XP</p>
          <p className="muted" style={{ fontSize: 12 }}>{recentCount} {recentCount === 1 ? "logro" : "logros"}</p>
        </div>
        <div>
          <p className="lbl">Niveles para prestigio</p>
          <p className="level-stat">{LEVELS_PER_PRESTIGE - level.level}</p>
        </div>
      </div>
    </section>
  );
}
