import { RecheckButton } from "./RecheckButton";

export function PrivateNotice({ name, own = false }: { name: string; own?: boolean }) {
  return (
    <div className="notice" role="status">
      <b>{own ? "Tu perfil de Steam es privado" : `El perfil de ${name} es privado`}</b> o sus detalles de juego están ocultos,
      así que Steam no deja ver los logros.
      {own ? (
        <>
          {" "}Para arreglarlo, en Steam ve a <b>tu perfil › Editar perfil › Configuración de privacidad</b> y pon en <b>Público</b> tanto
          «Mi perfil» como <b>«Detalles de juego»</b>. Después pulsa el botón.
          <RecheckButton />
        </>
      ) : (
        <> Para verlo aquí, tendría que poner sus «Detalles de juego» en Público en Steam.</>
      )}
    </div>
  );
}
