import type { XpEvent } from "@/lib/db";
import { eventDates, eventEnds, fmtMult } from "@/lib/events";

const Bolt = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M13 2 3 14h9l-1 8 10-12h-9z" />
  </svg>
);

/** Aviso de evento de XP: activo (dorado) o próximo (más discreto). */
export function EventBanner({ event, upcoming = false }: { event: XpEvent; upcoming?: boolean }) {
  return (
    <p className={`weekend-banner${upcoming ? " upcoming" : ""}`} role="status">
      <Bolt />
      {upcoming ? (
        <span>
          <b>Próximo evento: {event.name}.</b> Las misiones darán {fmtMult(event.multiplier)} de XP {eventDates(event)}.
        </span>
      ) : (
        <span>
          <b>¡{event.name}!</b> Las misiones dan {fmtMult(event.multiplier)} de XP {eventEnds(event)}.
        </span>
      )}
    </p>
  );
}
