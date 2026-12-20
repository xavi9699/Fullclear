// Siluetas grises animadas que se muestran mientras carga una página.

export function Sk({ w = "100%", h = 14, r = 8, style }: { w?: number | string; h?: number | string; r?: number; style?: React.CSSProperties }) {
  return <span className="sk" style={{ width: w, height: h, borderRadius: r, ...style }} />;
}

export function SkGameGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="games">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card game-card" style={{ pointerEvents: "none" }}>
          <Sk w="100%" h="auto" r={0} style={{ aspectRatio: "460 / 215" }} />
          <div className="game-body" style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Sk w={46} h={46} r={23} />
            <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
              <Sk w="75%" h={14} />
              <Sk w="45%" h={11} />
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkStats({ count = 4 }: { count?: number }) {
  return (
    <div className="stats">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card stat" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Sk w="55%" h={11} />
          <Sk w="40%" h={26} />
        </div>
      ))}
    </div>
  );
}

export function SkRows({ count = 6, icon = 56 }: { count?: number; icon?: number }) {
  return (
    <div className="card ach-list">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="ach">
          <Sk w={icon} h={icon} r={10} />
          <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
            <Sk w="35%" h={15} />
            <Sk w="70%" h={12} />
            <Sk w="25%" h={11} />
          </span>
          <Sk w={70} h={14} />
        </div>
      ))}
    </div>
  );
}

/** Mensaje que acompaña a las siluetas, para que se entienda la espera. */
export function LoadingNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="muted loading-note" role="status">
      <span className="loading-dot" aria-hidden="true" />
      {children}
    </p>
  );
}
