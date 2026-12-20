export function LogoMark({ size = 28, accent = "#C9A55C" }: { size?: number; accent?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.16 4.63A9 9 0 1 0 20.69 9.67" stroke="#E8E6E1" strokeWidth="2" />
      <path d="M7.6 12.4l3.2 3.2L21.2 5.2" stroke={accent} strokeWidth="2.4" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <LogoMark />
      <span className="word"><span>Full</span><b>Clear</b></span>
    </span>
  );
}
