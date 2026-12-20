export function PrivateNotice({ name }: { name: string }) {
  return (
    <div className="notice" role="status">
      <b>El perfil de {name} es privado</b> o sus detalles de juego están ocultos, así que Steam no deja ver sus logros.
      Para usar FullClear, en Steam ve a <b>Perfil › Editar perfil › Configuración de privacidad</b> y pon
      «Detalles de juego» en <b>Público</b>. Los cambios pueden tardar unos minutos en notarse.
    </div>
  );
}
