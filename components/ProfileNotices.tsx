import type { Profile } from "@/lib/profile";
import { LibraryLoader } from "./LibraryLoader";

/** Avisos sobre el estado del análisis de un perfil: Steam lento, biblioteca a medias o límite diario alcanzado. */
export function ProfileNotices({ profile, own }: { profile: Profile; own: boolean }) {
  const { pending, target, budget, account, player } = profile;
  const done = Math.max(0, target - pending);
  const parts: React.ReactNode[] = [];

  if (profile.incomplete && pending === 0) {
    parts.push(
      <p key="slow" className="notice" role="status">
        Steam va lento ahora mismo y algunos juegos no se han podido actualizar. Recarga la página en un momento para completar los datos.
      </p>,
    );
  }

  if (pending > 0 && !profile.isPrivate) {
    if (budget === "full") {
      parts.push(
        <div key="full" className="notice" role="status">
          <b>¡Hoy FullClear está a tope!</b> Está entrando muchísima gente y hemos llegado al máximo de consultas diarias que
          Steam nos permite.{" "}
          {own
            ? done > 0
              ? `Ya tenemos ${done} de ${target} juegos analizados; el resto se analizará solo en tu próxima visita a partir de mañana.`
              : "Tu cuenta ya está creada: vuelve mañana y analizaremos tu biblioteca entera."
            : "Vuelve mañana para ver este perfil completo."}
        </div>,
      );
    } else if (own) {
      parts.push(<LibraryLoader key="loader" pending={pending} target={target} />);
    } else {
      parts.push(
        <p key="partial" className="notice" role="status">
          {account
            ? `Este perfil aún se está preparando: de momento se han analizado ${done} de ${target} juegos.`
            : `Se muestran los ${done} juegos más jugados de ${player.personaname}. Cuando entre en FullClear con su cuenta de Steam, se verá su perfil completo.`}
        </p>,
      );
    }
  }

  return parts.length > 0 ? <>{parts}</> : null;
}
