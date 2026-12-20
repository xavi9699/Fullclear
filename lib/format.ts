// "always": agrupa también los números de 4 cifras (3.453), que por defecto en español irían juntos.
const nf = new Intl.NumberFormat("es-ES", { useGrouping: "always" } as Intl.NumberFormatOptions);
const pf = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });

export const num = (n: number) => nf.format(n);
export const pct1 = (n: number | null) => (n === null ? "—" : `${pf.format(n)} %`);
export const hours = (min: number) => `${nf.format(Math.round(min / 60))} h`;

export function ago(unix: number): string {
  if (!unix) return "";
  const s = Math.floor(Date.now() / 1000) - unix;
  if (s < 3600) return `hace ${Math.max(1, Math.floor(s / 60))} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  if (d === 1) return "ayer";
  if (d < 30) return `hace ${d} días`;
  return new Date(unix * 1000).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
}
