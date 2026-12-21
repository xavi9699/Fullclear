// Fechas en hora de España (Europe/Madrid), para que el «día» de las misiones empiece a medianoche española.

export const TZ = "Europe/Madrid";

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

/** Día en formato AAAA-MM-DD, en hora de España. */
export function madridDay(date: Date | number = new Date()): string {
  return dayFmt.format(typeof date === "number" ? new Date(date) : date);
}

/** Minutos de diferencia entre la hora de España y UTC en ese momento (60 en invierno, 120 en verano). */
function offsetMinutes(at: Date): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")?.value ?? "GMT+01:00";
  const m = name.match(/GMT([+-])(\d{2}):?(\d{2})?/);
  if (!m) return 60;
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

/** Instante (segundos unix) en que empieza un día AAAA-MM-DD en hora de España. */
export function dayStartUnix(day: string): number {
  const [y, mo, d] = day.split("-").map(Number);
  const utcMidnight = Date.UTC(y, mo - 1, d);
  // Se calcula el desfase en ese día concreto (cambia con el horario de verano).
  const off = offsetMinutes(new Date(utcMidnight + 12 * 3600 * 1000));
  return Math.floor((utcMidnight - off * 60000) / 1000);
}

export function addDays(day: string, n: number): string {
  const [y, mo, d] = day.split("-").map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/** Segundos que faltan para la próxima medianoche española. */
export function secondsToMidnight(now = Date.now()): number {
  const tomorrow = addDays(madridDay(now), 1);
  return Math.max(0, dayStartUnix(tomorrow) - Math.floor(now / 1000));
}
