// Textos de los eventos de XP (compartidos por el inicio, la portada y las misiones).

import type { XpEvent } from "./db";

export const fmtMult = (m: number) => `×${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 }).format(m)}`;

// «sábado 26 de diciembre» (sin la coma que pone el formato estándar tras el día de la semana)
const fmtDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).replace(",", "");

/** «del sábado 26 de diciembre al domingo 27 de diciembre» o «el sábado 26 de diciembre». */
export function eventDates(e: XpEvent): string {
  return e.start_day === e.end_day ? `el ${fmtDay(e.start_day)}` : `del ${fmtDay(e.start_day)} al ${fmtDay(e.end_day)}`;
}

export function eventEnds(e: XpEvent): string {
  return `hasta el ${fmtDay(e.end_day)} a medianoche`;
}
