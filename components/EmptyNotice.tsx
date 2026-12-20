export function EmptyNotice({ owned }: { owned: number }) {
  return (
    <div className="notice" role="status">
      Steam dice que tienes {owned} juegos, pero no ha devuelto logros de ninguno. Suele pasar si en
      <b> Configuración de privacidad</b> los «Detalles de juego» no están en <b>Público</b>, o si acabas de cambiarlo
      (Steam tarda unos minutos). Vuelve a cargar la página en un rato.
    </div>
  );
}
