import Link from "next/link";
import { PrivacyGuide } from "./PrivacyGuide";

export function EmptyNotice({ owned, own = false }: { owned: number; own?: boolean }) {
  if (own) return <PrivacyGuide reason="hidden" check />;
  return (
    <div className="notice" role="status">
      Steam dice que hay {owned} juegos en esta cuenta, pero no ha devuelto logros de ninguno. Suele pasar si en
      <b> Configuración de privacidad</b> los «Detalles de juego» no están en <b>Público</b>, o si se acaba de cambiar.{" "}
      <Link href="/perfil-privado">Cómo arreglarlo</Link>
    </div>
  );
}
