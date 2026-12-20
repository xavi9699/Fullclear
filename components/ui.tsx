import { headerImages } from "@/lib/steam";
import { SteamImg } from "./SteamImg";
import { tierFor } from "@/lib/xp";

export function Track({ pct, color }: { pct: number; color?: string }) {
  return (
    <div className="track" role="presentation">
      <div style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: color }} />
    </div>
  );
}

export function TierChip({ percent }: { percent: number | null }) {
  const t = tierFor(percent);
  return <span className="chip" style={{ color: t.color }}>{t.label}</span>;
}

export function Cover({ appid, name, done = false }: { appid: number; name: string; done?: boolean }) {
  const real = appid < 990000000; // los juegos del modo demo (IDs 990000001+) no tienen portada
  return (
    <div className="cover">
      <div className="fallback">{name}</div>
      {real && <SteamImg sources={headerImages(appid)} />}
      {done && (
        <span className="seal">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
          100 %
        </span>
      )}
    </div>
  );
}

export function AchIcon({ src, percent, size = 56 }: { src?: string; percent: number | null; size?: number }) {
  const t = tierFor(percent);
  return (
    <div className="ach-icon" style={{ borderColor: t.color, width: size, height: size }}>
      {src ? (
        <SteamImg sources={[src, src.replace("cdn.akamai.steamstatic.com", "cdn.cloudflare.steamstatic.com")]} fallback={<span aria-hidden="true">✦</span>} />
      ) : (
        <span aria-hidden="true">✦</span>
      )}
    </div>
  );
}

export function Ring({ pct, done }: { pct: number; done: boolean }) {
  const c = 2 * Math.PI * 18;
  return (
    <span className="ring" aria-hidden="true">
      <svg width="46" height="46" viewBox="0 0 44 44">
        <circle cx="22" cy="22" r="18" fill="none" stroke="#252C38" strokeWidth="3.5" />
        <circle cx="22" cy="22" r="18" fill="none" stroke={done ? "#C9A55C" : "#E8E6E1"} strokeWidth="3.5" strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 22 22)" />
      </svg>
      <span className={done ? "ring-label done" : "ring-label"}>
        {done ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg>
        ) : (
          <>{pct}<small>%</small></>
        )}
      </span>
    </span>
  );
}
