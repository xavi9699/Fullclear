import { RecheckButton } from "./RecheckButton";

export function EmptyNotice({ owned, own = false }: { owned: number; own?: boolean }) {
  return (
    <div className="notice" role="status">
      Steam dice que hay {owned} juegos en esta cuenta, pero no ha devuelto logros de ninguno. Suele pasar si en
      <b> Configuración de privacidad</b> los «Detalles de juego» no están en <b>Público</b>, o si se acaba de cambiar.
      {own && <RecheckButton />}
    </div>
  );
}
