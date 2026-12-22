# FullClear v0.4

Portal de logros de Steam: progreso por juego, XP según la rareza, niveles con prestigio y perfil público con vitrina.

## Qué incluye esta versión

- **Entrar con Steam** (OpenID). La contraseña se escribe en la web oficial de Steam; FullClear solo recibe el SteamID público.
- **Consultar cualquier perfil público** sin iniciar sesión: basta con pegar el enlace del perfil en la portada.
- **Inicio**: nivel, prestigio, estadísticas, juegos en progreso y últimos logros conseguidos.
- **Biblioteca**: todos los juegos con logros, con filtros, buscador y % completado.
- **Ficha de juego**: todos los logros con su **icono real de Steam** (en color si está conseguido y en gris si no), rareza, XP y fecha. Incluye logros secretos con botón «Revelar» y marcado manual (sin XP, guardado en el navegador).
- **Perfil público**: nivel, estadísticas, los 6 logros más raros y la vitrina de juegos.
- Textos de Steam en **español de España** cuando el juego los tiene traducidos; si no, en inglés.
- **Modo demo**: si no hay clave de Steam configurada, la web funciona con datos de ejemplo.

### Novedades de la v0.4 (preparación del lanzamiento)

- **Protección del límite diario de Steam**: se lleva la cuenta de las consultas gastadas cada día (tabla `steam_usage`).
  Según lo gastado, cada visita analiza como mucho 80, 25 o 0 juegos nuevos. Si se llega al tope, la web sigue
  funcionando con los datos guardados y muestra un aviso amable en vez de un error. Se puede ajustar con
  `STEAM_DAILY_BUDGET` (por defecto 80000). El consumo del día aparece en `/api/diagnostico`.
- **Carga progresiva de la biblioteca**: la primera vez se analizan primero los juegos jugados hace poco y los más
  jugados. Una barra de progreso va completando el resto sola mientras la página esté abierta.
- **Guía para el perfil privado**: pasos ilustrados con enlace directo a la privacidad de Steam y botón de comprobar.
  También está como página pública en `/perfil-privado`.
- **Enlaces al Discord**: en la cabecera, el pie, la portada y el inicio. La invitación se puede cambiar con
  `NEXT_PUBLIC_DISCORD_URL`.

### Novedades de la v0.3

- **Progreso por juego en la base de datos** (tabla `user_games`): tras la primera visita, solo se pide a Steam lo que ha cambiado (juegos jugados desde la última vez). La rareza se refresca cada 7 días. Protege el límite de 100.000 consultas diarias y acelera mucho la carga.
- **Ranking** (`/ranking`): pestañas «Este mes» (logros conseguidos este mes según Steam + misiones del mes), «Global» (XP total) y «Cazadores de rarezas» (legendarios). Podio, top 20, tu posición y quién va justo delante. Respeta la opción de no aparecer.
- **Páginas públicas por juego** (`/juego/<appid>` sin sesión): todos los logros en español con rareza y XP, pensadas para buscadores. Con `sitemap.xml` y `robots.txt`.
- **Sugerencias y fallos**: formulario en el pie de página y bandeja para el administrador en `/admin/sugerencias`.
- **Vercel Web Analytics** (sin cookies). Hay que activarlo en el panel de Vercel: pestaña **Analytics › Enable**.

### Novedades de la v0.2

- **Base de datos** (PostgreSQL en Neon, región Frankfurt): guarda los usuarios que inician sesión, un resumen de sus estadísticas y los logros marcados a mano, que ahora se ven desde cualquier dispositivo. Las tablas se crean solas la primera vez. Si la base de datos falla, la web sigue funcionando sin ella.
- **Tarjeta para compartir**: al pegar el enlace de un perfil (`/u/…`) en Discord, WhatsApp, X o Telegram aparece una imagen con el avatar, nivel, rango, estadísticas y los logros más raros. En el perfil propio hay un botón «Compartir mi perfil» con vista previa, copiar enlace y descargar imagen.
- **Misiones diarias**: tres al día (fácil, media y difícil), elegidas al azar de un catálogo y comprobadas con la fecha real de cada logro en Steam. Dan XP extra que suma al nivel. Completar las tres mantiene la **racha**, que multiplica la XP de las misiones (+10 % por día, hasta ×1,5). Se renuevan a medianoche, hora de España. Código en `lib/missions.ts`.
- **Eventos de XP**: el administrador programa en `/admin/eventos` eventos (por ejemplo, un fin de semana de XP doble) que multiplican la XP de las misiones. La web los anuncia 7 días antes. Para ser administrador, añade tu SteamID64 a la variable `ADMIN_STEAMIDS` en Vercel (varios, separados por comas).
- **XP diaria** guardada en la tabla `xp_daily` (base para el ranking mensual) y **gráfica de actividad** de las últimas 12 semanas en el perfil.
- **Casi completados** en el inicio y **siguientes logros recomendados** en cada juego (los pendientes que más jugadores tienen).
- **Vitrina personalizable**: estrella ☆ para destacar hasta 6 logros y botón para fijar hasta 8 juegos arriba de la vitrina.
- **Ajustes** (`/ajustes`): aparecer o no en el ranking, lluvia de logros guardada en la cuenta, gestionar destacados y juegos fijados, y borrar tus datos (derecho de supresión del RGPD).
- **Contador de cazadores** en la portada (se muestra a partir de 10 usuarios registrados).

## Publicarla en internet (gratis, unos 15 minutos)

### 1. Subir el código a GitHub
1. Entra en <https://github.com/new>, ponle de nombre `fullclear`, déjalo en **Public** o **Private** y pulsa **Create repository**.
2. En la página del repositorio vacío, pulsa **uploading an existing file**.
3. Descomprime `fullclear.zip` en tu ordenador, abre la carpeta `fullclear`, selecciona **todo su contenido** (no la carpeta en sí) y arrástralo a la página.
4. Pulsa **Commit changes**.

### 2. Conseguir la clave de la API de Steam
1. Entra en <https://steamcommunity.com/dev/apikey> con tu cuenta de Steam.
2. En «Nombre de dominio» escribe `fullclear.vercel.app` (o el dominio que vayas a usar) y acepta las condiciones.
3. Copia la clave. **No la compartas con nadie ni la publiques en GitHub.**

Puedes saltarte este paso de momento: la web arrancará en modo demo.

### 3. Publicar en Vercel
1. Entra en <https://vercel.com/signup> y regístrate **con tu cuenta de GitHub**.
2. Pulsa **Add New… › Project**, elige el repositorio `fullclear` y pulsa **Import**.
3. Despliega **Environment Variables** y añade:
   - `STEAM_API_KEY` → la clave del paso 2
   - `SESSION_SECRET` → un texto largo e inventado, de 40 caracteres o más (por ejemplo, varias palabras y números seguidos)
   - `ADMIN_STEAMIDS` → tu SteamID64 (el número de 17 cifras que sale en la dirección de «Mi perfil»), para poder programar eventos de XP
   - `DATABASE_URL` → la añade Vercel sola al conectar una base de datos Neon desde la pestaña **Storage** (elige la región Frankfurt)
4. Pulsa **Deploy**. En un par de minutos tendrás la web en una dirección del tipo `https://fullclear-xxxx.vercel.app`.

Si añades o cambias la clave más tarde (en **Settings › Environment Variables**), vuelve a desplegar desde **Deployments › … › Redeploy**.

### 4. Requisito para los usuarios
Para que FullClear lea los logros de alguien, en Steam debe tener **Perfil › Editar perfil › Configuración de privacidad › Detalles de juego: Público**. Si no, la web muestra un aviso con estas instrucciones.

## Probarla en tu ordenador (opcional)

Necesitas [Node.js](https://nodejs.org) 20 o superior.

```bash
npm install
cp .env.example .env.local   # y rellena las variables si quieres datos reales
npm run dev
```

Abre <http://localhost:3000>.

## Cómo funciona por dentro

| Carpeta | Qué hay |
|---|---|
| `app/` | Páginas (`/`, `/inicio`, `/biblioteca`, `/juego/[appid]`, `/u/[id]`) y rutas de inicio de sesión |
| `components/` | Piezas de la interfaz: logo, cabecera, listas de juegos y de logros |
| `lib/steam.ts` | Llamadas a la API de Steam, con caché para no gastar llamadas |
| `lib/profile.ts` | Cálculo del progreso, la XP y los logros destacados de un jugador |
| `lib/xp.ts` | Rarezas, XP por logro, curva de niveles y prestigio |
| `lib/demo.ts` | Datos de ejemplo del modo demo |

**Experiencia:** común (más del 50 % de jugadores) 10 XP · poco común (20–50 %) 25 · raro (5–20 %) 60 · épico (1–5 %) 150 · legendario (menos del 1 %) 400. Completar un juego al 100 % da un 25 % extra de su XP. Cada nivel cuesta un poco más que el anterior, y cada 100 niveles se sube un prestigio.

**Caché:** los datos de cada juego (iconos, nombres y % global) se guardan 24 horas, y los logros de cada jugador, 5 minutos. La primera visita a un perfil con muchos juegos puede tardar unos segundos; las siguientes son instantáneas. En esta versión se analizan como máximo los 400 juegos más jugados de cada perfil.

FullClear no está afiliado a Valve ni a Steam.
