import Link from "next/link";
import { PrivacyGuide } from "./PrivacyGuide";

export function PrivateNotice({ name, own = false }: { name: string; own?: boolean }) {
  if (own) return <PrivacyGuide reason="private" check />;
  return (
    <div className="notice" role="status">
      <b>El perfil de {name} es privado</b> o sus detalles de juego están ocultos, así que Steam no deja ver sus logros.
      Para verlo aquí, tendría que poner sus «Detalles de juego» en Público en Steam.{" "}
      <Link href="/perfil-privado">¿Es tu perfil? Mira cómo hacerlo en un minuto.</Link>
    </div>
  );
}
