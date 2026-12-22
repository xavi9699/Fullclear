import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacidad y aviso legal" };

// Datos del responsable.
const RESPONSABLE = "Xavier Broncano Alcaraz";
const CONTACTO = "xavierbvalladolid@gmail.com";
const ACTUALIZADO = "22 de diciembre de 2026";

export default function Privacidad() {
  return (
    <main className="page container">
      <article className="prose">
        <p className="lbl">Última actualización: {ACTUALIZADO}</p>
        <h1 style={{ fontSize: 36 }}>Privacidad y aviso legal</h1>
        <p>
          FullClear es un proyecto personal y gratuito para seguir el progreso de logros de Steam. Aquí te contamos, de forma
          sencilla, qué datos usamos y para qué.
        </p>

        <h2>Quién es el responsable</h2>
        <p>
          El responsable de FullClear y del tratamiento de los datos es {RESPONSABLE}. Puedes escribir a <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a> para
          cualquier consulta sobre privacidad o sobre la web.
        </p>

        <h2>Qué datos usamos</h2>
        <p>Solo datos <b>públicos</b> de tu perfil de Steam, que obtenemos a través de la API web oficial de Steam:</p>
        <ul>
          <li>Tu identificador de Steam (SteamID), tu nombre público y tu avatar.</li>
          <li>Tu lista de juegos y el tiempo jugado, si los tienes públicos.</li>
          <li>Los logros que has conseguido en cada juego y su fecha.</li>
        </ul>
        <p>
          <b>Nunca vemos tu contraseña.</b> El inicio de sesión se hace en la web oficial de Steam, que solo nos confirma tu
          SteamID. No pedimos correo, teléfono ni ningún otro dato.
        </p>

        <h2>Para qué los usamos</h2>
        <p>
          Para mostrarte tu progreso, calcular tu experiencia, nivel y prestigio, y enseñar tu perfil público de FullClear.
          No vendemos ni cedemos tus datos, no hacemos publicidad personalizada y no creamos perfiles comerciales.
        </p>

        <h2>Base legal</h2>
        <p>
          Tratamos tus datos porque tú lo pides al iniciar sesión con Steam (consentimiento) y, en el caso de los perfiles
          que cualquiera puede consultar pegando un enlace, por interés legítimo, ya que se trata de información que el propio
          jugador ha hecho pública en Steam. Si quieres que tu perfil no se vea en FullClear, basta con poner tus «Detalles de
          juego» como privados en Steam.
        </p>

        <h2>Qué guardamos y cuánto tiempo</h2>
        <p>Cuando inicias sesión con Steam, guardamos en nuestra base de datos:</p>
        <ul>
          <li>Tu SteamID, tu nombre público y la dirección de tu avatar.</li>
          <li>
            Un resumen de tus estadísticas en FullClear: experiencia, nivel, prestigio, número de logros, juegos completados,
            logros legendarios, rareza media y tus tres logros más raros. Sirve para la tarjeta de compartir y, en el futuro,
            para el ranking.
          </li>
          <li>Tu XP de cada día (para tu gráfica de progreso y los rankings mensuales).</li>
          <li>Tus misiones diarias, cuáles has completado, la XP que te han dado y tu racha.</li>
          <li>Los logros que marcas a mano, tus logros destacados y los juegos que fijas en tu vitrina.</li>
          <li>Tus preferencias: aparecer o no en el ranking y la lluvia de logros.</li>
          <li>Tu progreso en cada juego (logros conseguidos y su fecha), para no tener que pedírselo a Steam en cada visita.</li>
          <li>Las fechas de alta y de tu último inicio de sesión.</li>
        </ul>
        <p>
          Los guardamos mientras tengas cuenta. Puedes borrarlo todo en cualquier momento desde <b>Ajustes</b>, con el enlace
          «Borrar mis datos de FullClear». Del resto de consultas a Steam solo se conservan copias temporales para no repetirlas: 5 minutos para tus logros,
          10 minutos para tu lista de juegos y hasta 24 horas para los datos generales de cada juego.
        </p>
        <p>
          De los perfiles que alguien consulta sin haberse registrado en FullClear no guardamos nada, salvo esas copias
          temporales.
        </p>

        <h2>Cookies y almacenamiento en tu navegador</h2>
        <ul>
          <li>
            <b>fc_session</b>: cookie técnica que mantiene tu sesión iniciada durante 30 días. Es imprescindible para que la
            web funcione, por eso no pedimos consentimiento para ella. Se borra al pulsar «Salir».
          </li>
          <li>
            <b>Almacenamiento local</b>: tu preferencia de la lluvia de logros también se guarda en tu navegador, para
            aplicarla antes de que cargue la página.
          </li>
        </ul>
        <p>No usamos cookies de análisis, publicidad ni seguimiento.</p>

        <h2>Estadísticas de visitas</h2>
        <p>
          Usamos <b>Vercel Web Analytics</b> para saber cuántas personas visitan la web, qué páginas ven y desde dónde llegan
          (por ejemplo, desde Google o desde Discord). No usa cookies ni guarda datos que te identifiquen: solo cifras agregadas.
        </p>

        <h2>Sugerencias</h2>
        <p>
          Si nos envías una sugerencia o un aviso de fallo, guardamos el mensaje, la página desde la que lo enviaste y, si has
          iniciado sesión, tu SteamID, para poder revisarlo. Si quieres que lo borremos, escríbenos.
        </p>

        <h2>Quién más interviene</h2>
        <ul>
          <li><b>Valve Corporation (Steam)</b>: fuente de los datos y del inicio de sesión.</li>
          <li>
            <b>Neon</b>: aloja nuestra base de datos en servidores de Frankfurt (Alemania), dentro de la Unión Europea.
          </li>
          <li>
            <b>Vercel Inc.</b>: aloja la web. Sus servidores pueden estar en Estados Unidos y en otros países fuera de la
            Unión Europea; Vercel aplica las garantías que exige el RGPD para estas transferencias.
          </li>
          <li><b>Google Fonts</b>: sirve las tipografías de la web, por lo que tu navegador se conecta a sus servidores.</li>
        </ul>

        <h2>Tus derechos</h2>
        <p>
          Puedes pedir acceso, rectificación, supresión, oposición, limitación o portabilidad de tus datos escribiendo a{" "}
          <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a>. Si crees que no hemos atendido bien tu petición, puedes reclamar ante la{" "}
          <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">Agencia Española de Protección de Datos</a>.
        </p>

        <h2>Aviso legal</h2>
        <p>
          FullClear no está afiliado, patrocinado ni respaldado por Valve Corporation ni por Steam. Steam y su logotipo son
          marcas de Valve Corporation. Los nombres, portadas e iconos de los juegos y logros pertenecen a sus respectivos
          propietarios y se muestran solo para identificar cada juego. FullClear se ofrece tal cual, sin garantía de que los
          datos estén siempre disponibles o actualizados, ya que dependen del servicio de Steam.
        </p>
      </article>
    </main>
  );
}
