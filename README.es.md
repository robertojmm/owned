<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/assets/mark-light.svg" />
    <img src="design/logo/mark-dark.svg" alt="" width="110" />
  </picture>
</p>

<h1 align="center">Owned?</h1>

<p align="center">Escanea un libro en la librería y sabrás al momento si ya lo tienes, aunque no haya cobertura.</p>

<p align="center">
  <a href="https://github.com/robertojmm/owned/actions/workflows/ci.yml"><img src="https://github.com/robertojmm/owned/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/github/package-json/v/robertojmm/owned?label=versión" alt="Versión" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-AGPL--3.0-blue" alt="Licencia AGPL-3.0" /></a>
  <a href="https://owned-library.vercel.app"><img src="https://img.shields.io/badge/demo-pruébala_sin_registro-ff5a36" alt="Prueba la demo sin registrarte" /></a>
</p>

<p align="center"><a href="README.md">English</a> · <b>Español</b></p>

<p align="center"><a href="https://owned-library.vercel.app"><b>Prueba la demo</b></a>: sin registro, con una biblioteca de treinta libros lista para tocar</p>

<table align="center">
  <tr>
    <td><img src="screenshots/desktop/es/landing.png" alt="La página de inicio, con un muro de portadas de clásicos moviéndose detrás del titular" width="420" /></td>
    <td><img src="screenshots/desktop/es/collection.png" alt="La colección en un ordenador, con las portadas de los libros" width="420" /></td>
  </tr>
</table>

<table align="center">
  <tr>
    <td align="center" width="25%"><h3>0</h3><sub>rayas de cobertura para<br />escanear y comprobar</sub></td>
    <td align="center" width="25%"><h3>0</h3><sub>emails pedidos, anuncios<br />o rastreadores</sub></td>
    <td align="center" width="25%"><h3>1/s</h3><sub>peticiones a Open Library como mucho,<br />compartidas por todas las funciones</sub></td>
    <td align="center" width="25%"><h3>800+</h3><sub>tests contra<br />un Postgres de verdad</sub></td>
  </tr>
</table>

## Por qué Owned?

- **Responde en la librería.** Escanea el código de barras y sabrás al momento si tienes el libro, otra edición o si está en tus deseos.
- **Funciona sin cobertura, en todos tus dispositivos.** Tu colección, tus deseos y tus lecturas viven en el móvil, y lo que cambies sin conexión llega a tus otros dispositivos en cuanto vuelve la red.
- **No pide nada sobre ti.** Basta un nombre de usuario y una contraseña. Sin email, sin analítica, sin anuncios.
- **Es social solo si tú quieres.** Los perfiles son privados por defecto. Haz público el tuyo para seguir a otros lectores, encontrar a quien puntúa como tú y compartir tus reseñas.
- **Es tuyo para llevártelo.** Exporta todo en JSON o CSV, borra tu cuenta con todo lo que tiene o monta tu propia copia: el código es abierto.

## Funciones

<table align="center">
  <tr>
    <td align="center" width="33%"><img src="apps/web/public/landing/es/check.webp" alt="Un libro escaneado que ya está en la colección, en un móvil" width="200" /><br /><b>¿Ya lo tengo?</b><br /><sub>Escanea o busca por título, autor o ISBN.</sub></td>
    <td align="center" width="33%"><img src="apps/web/public/landing/es/collection.webp" alt="La colección en una cuadrícula de portadas, en un móvil" width="200" /><br /><b>Tu colección</b><br /><sub>Con filtros y orden, y cada edición que tienes.</sub></td>
    <td align="center" width="33%"><img src="apps/web/public/landing/es/wishes.webp" alt="Una lista de deseos compartida, en un móvil" width="200" /><br /><b>Deseos para compartir</b><br /><sub>Con un enlace que se abre sin cuenta.</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="apps/web/public/landing/es/year.webp" alt="El resumen del año, en un móvil" width="200" /><br /><b>Tu año en libros</b><br /><sub>Un reto anual con su ritmo y un resumen para compartir como imagen.</sub></td>
    <td align="center"><img src="apps/web/public/landing/es/social.webp" alt="El perfil de otro lector, con cuánto os parecéis leyendo, en un móvil" width="200" /><br /><b>Lectores como tú</b><br /><sub>Mira cuánto os parecéis y sigue a lectores públicos.</sub></td>
    <td align="center"><img src="apps/web/public/landing/es/home.webp" alt="La pantalla de inicio, con el libro que se está leyendo y los últimos añadidos, en un móvil" width="200" /><br /><b>Inicio</b><br /><sub>Lo que estás leyendo, lo último que añadiste y tu reto.</sub></td>
  </tr>
</table>

- **Añadir libros**: de uno en uno, hasta 300 de golpe escaneando o pegando ISBN, o a mano cuando nadie los conoce. Los libros guardados solo con su ISBN se completan en segundo plano.
- **Sobre cada libro**: portadas, sinopsis en tu idioma, páginas, formato y saga, de Open Library, y la introducción de su artículo de Wikipedia cuando no hay sinopsis.
- **Lecturas**: fechas opcionales, tantas relecturas como quieras, la página por la que vas, notas y reseñas.
- **Avisos** en la app y como notificaciones push en móviles y ordenadores.
- **Cuentas por invitación**, con un código de recuperación en lugar de un email, y una demo para probarla sin cuenta.
- **Un panel de administración y revisores** para mantener al día el catálogo común: correcciones, duplicados, portadas y los cambios que sugieren los lectores.
- **Sonidos** que te dicen de oído lo que ha encontrado el escáner.
- **Instalable** en móviles y ordenadores, se abre sin conexión y está en español e inglés.

## Lo que Owned? no hará

- **Pedirte el email.** Una contraseña olvidada se recupera con un código de recuperación.
- **Seguirte el rastro.** Sin analítica ni más cookies que las de la sesión, así que tampoco hay aviso de cookies.
- **Mostrar anuncios.**
- **Enseñar tu colección a nadie por defecto.** Una lista de deseos compartida muestra los deseos y nada más.
- **Dejar que los admins miren tus estanterías.** Ven cifras, reseñas públicas y denuncias, nunca lo que cada lector tiene, lee o desea.
- **Contarle a nadie nada de ti.** Las peticiones a Open Library, Wikidata y Wikipedia solo llevan datos de libros.
- **Pisar una corrección.** Los libros encontrados en Open Library se insertan, nunca se actualizan, así que lo que arregló un admin o un revisor se queda arreglado.
- **Saturar una API gratuita.** Una petición por segundo a Open Library, compartida por todas las funciones serverless.
- **Abrir el registro a todo el mundo.** Las cuentas llegan por invitación; la demo está abierta a cualquiera.

## Preguntas frecuentes

<details>
<summary><b>¿Puedo probarla sin cuenta?</b></summary>

Sí. La demo te da una cuenta propia con treinta libros de ejemplo, lecturas y notas, y la borra al cabo de un día. No puede hacer público su perfil, escribir reseñas ni compartir su lista de deseos.

</details>

<details>
<summary><b>¿Cómo consigo una cuenta?</b></summary>

Con una invitación de alguien que ya tenga una. Cada lector puede tener tres enlaces de invitación esperando, que crean una cuenta cada uno y duran siete días.

</details>

<details>
<summary><b>¿Qué se guarda de mí y puedo llevármelo?</b></summary>

Tu nombre de usuario, tu colección, tus deseos, tus lecturas y lo que decidas publicar. Puedes exportarlo todo en JSON o CSV, y al borrar tu cuenta se borra todo lo que tiene. Los detalles están en la [página de privacidad y condiciones](https://owned-library.vercel.app/legal).

</details>

<details>
<summary><b>¿Funciona en iPhone?</b></summary>

Sí, desde el navegador o instalada en la pantalla de inicio. El escáner usa la Barcode Detection API, o ZXing en WebAssembly donde el navegador no la tiene. En iPhone y iPad las notificaciones push solo llegan con la app en la pantalla de inicio.

</details>

<details>
<summary><b>¿De dónde salen los datos de los libros?</b></summary>

De Open Library, y la sinopsis de Wikipedia cuando Open Library no tiene, con un enlace al artículo y a su licencia. Cuando una edición no tiene portada, se toma prestada la de otra edición del mismo libro, y se avisa.

</details>

<details>
<summary><b>¿La AGPL me afecta si solo la uso?</b></summary>

No. Solo pide algo a quien ofrezca a otros una copia modificada: tiene que darles su código.

</details>

## Por dentro

- **Offline first, en varios dispositivos.** La colección, los deseos y las lecturas viven en el dispositivo, y cualquier cambio funciona sin conexión. Los cambios llevan la marca de un [reloj lógico híbrido](libs/sync/protocol/src/services/hybrid-clock.ts) y se [fusionan campo a campo](libs/sync/protocol/src/entries/merge-entries.ts), y unos [tests basados en propiedades](libs/sync/protocol/src/convergence.spec.ts) comprueban que cualquier número de dispositivos, en cualquier orden, con respuestas perdidas y relojes lentos, acaban con los mismos datos.
- **Una regla compartida por cliente y servidor.** El [protocolo de sincronización](libs/sync/protocol/src) es una librería sin framework, que usan tanto la [web](apps/web/src/device/synchroniser.ts) como la [API](libs/sync/server/src), así que la app responde lo mismo con o sin conexión.
- **Arquitectura hexagonal con contextos delimitados.** Catálogo, colección, lectura y cuenta tienen cada uno un dominio sin framework, casos de uso que solo conocen puertos y adaptadores para Kysely y NestJS. Los casos de uso que cambian varias cosas se ejecutan en una [unidad de trabajo](libs/kysely-unit-of-work/src/kysely-unit-of-work.ts).
- **Respetuosa con una API gratuita.** Las llamadas a Open Library pasan por una cadena de decoradores: una [caché de los libros no encontrados](libs/catalog/infrastructure/src/decorators/not-found-cache.metadata-provider-decorator.ts), un [circuit breaker](libs/catalog/infrastructure/src/decorators/circuit-breaker.metadata-provider-decorator.ts) y un [límite](libs/catalog/infrastructure/src/decorators/rate-limit.metadata-provider-decorator.ts) de una petición por segundo compartido por todas las funciones serverless.
- **Tareas en segundo plano detrás de un puerto**, con [BullMQ](libs/job-queue/src/adapters/bullmq-job-queue.ts) sobre un Redis propio y [Vercel Queues](libs/job-queue/src/adapters/vercel-job-queue.ts) en producción. [Los mismos tests](libs/job-queue/src/job-queue.spec.ts) se ejecutan contra las dos.
- **Avisos que se pueden retirar.** Un [único puerto](libs/notifications/application/src/services/notifier.ts) permite a cada contexto contar a los lectores lo que ha pasado. Los avisos del mismo tipo se [agrupan hasta leerse](libs/notifications/infrastructure/src/persistence/kysely-notification-inbox.ts), un seguimiento o un voto retirado los quita, y [Web Push](libs/notifications/infrastructure/src/adapters/web-push-sender.ts) los envía a cada dispositivo a través de la cola.
- **Herramientas de admin que mantienen los datos enteros.** [Fusionar dos libros duplicados](libs/admin/infrastructure/src/persistence/kysely-catalog-curation.ts) mueve ediciones, colecciones, deseos, lecturas, notas y reseñas en una transacción, y avisa a todos los dispositivos de cada lector implicado.
- **Probada contra un Postgres de verdad.** Más de 800 tests, con [PGlite](https://pglite.dev) ejecutando un Postgres real en memoria, así que no hace falta Docker. Los tests end-to-end con Playwright, en dos dispositivos que pierden la conexión, están en la rama `e2e-tests`.

## Decisiones de diseño

- **Gana el último que escribe, campo a campo, en lugar de un CRDT.** Una entrada son unos pocos registros (si se tiene, su libro, su etiqueta) y una lectura es un valor. Comparar relojes híbridos basta para eso, mantiene el protocolo lo bastante pequeño para probarlo a fondo y da el resultado que se espera: gana la última decisión, incluso desde un móvil con el reloj atrasado.
- **Las operaciones son idempotentes.** Cada cambio tiene su id, y el servidor recuerda los que ya aplicó, así que una respuesta perdida se puede reintentar sin peligro. Los olvida a los 30 días: uno que llegue otra vez más tarde se responde como superado si hay un cambio más reciente, así que nunca deshace nada.
- **Libros y ediciones por separado.** Lo que tienes es un libro; su edición es opcional y se puede elegir después. Una entrada apunta a su edición con una clave foránea compuesta `(isbn, book_id)`, así que la propia base de datos garantiza que una edición pertenece a su libro.
- **Sin email.** Las cuentas solo necesitan un nombre de usuario y una contraseña. Quien olvida la contraseña entra con un código de recuperación, del que solo se guarda una huella.
- **Serverless, sin servidor propio.** Web, API y tareas corren en Vercel, con Neon y Upstash. Lo que se comparte entre funciones, como los límites, vive en Redis, y las tareas se reintentan y se recuperan con un cron diario.
- **El catálogo común nunca se sobrescribe.** Los libros encontrados en Open Library se insertan, nunca se actualizan, así que una corrección de un admin o un revisor se queda.

## Cómo está hecha

Owned? la hace una sola persona, con [Claude Code](https://claude.com/claude-code) como compañero de programación.

- **Yo decido** qué hace la app y qué no, su arquitectura y sus decisiones de diseño, y cómo debe verse y comportarse cada pantalla.
- **Reviso cada cambio** antes de que entre, lo pruebo en un navegador y lo devuelvo cuando no está bien.
- **Claude escribe la mayor parte del código** a partir de esas decisiones, junto con sus tests, y boceta los diseños antes de construirlos.
- **Las comprobaciones no dependen de la confianza:** los tipos, el linter y más de 800 tests contra un Postgres de verdad tienen que pasar antes de subir nada.

## Privacidad y seguridad

- Las denuncias de una reseña nunca le dicen a su autor quién las envió, y su autor ve cuántos la encontraron útil, no quiénes.
- Una reseña retirada le dice a su autor qué norma publicada incumplió, con la explicación del admin si la hay, y cómo recurrir.
- Solo se puede seguir a perfiles públicos. Sus novedades muestran cuándo se apuntó algo, nunca las fechas de una lectura, y cuánto se ha leído de un libro en porcentaje, nunca la página.
- Los avisos nunca nombran a un lector con perfil privado, y una reseña útil dice cuántos, no quiénes. Los mensajes push pasan por el servicio push de cada navegador, y cerrar sesión los detiene en ese dispositivo.
- Las cuentas se crean solo por invitación. Solo se guarda un hash de cada código de invitación, así que un enlace no se puede mostrar dos veces, y nunca llega a los logs. Quién invitó a quién está en la exportación, y desaparece con cualquiera de las dos cuentas.
- Los datos sensibles se [ocultan en los logs](apps/api/src/app/log-redaction.ts), y los endpoints abiertos a cualquiera, como la recuperación, los perfiles públicos, las listas compartidas y las demos, tienen límite de peticiones.

## Stack

<p>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-149ECA?logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/NestJS-E0234E?logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Redis-FF4438?logo=redis&logoColor=white" alt="Redis" />
  <img src="https://img.shields.io/badge/PWA-5A0FC8?logo=pwa&logoColor=white" alt="PWA" />
  <img src="https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white" alt="Vercel" />
</p>

Un monorepo de pnpm en TypeScript, con dos apps (`apps/api`, `apps/web`) y las librerías que comparten (`libs`).

| Parte | Hecha con |
|---|---|
| API | NestJS, TypeBox, Kysely sobre PostgreSQL, Better Auth, Redis, BullMQ y Vercel Queues, pino |
| Web | React 19, Vite, React Router, TanStack Query, Tailwind CSS 4, Workbox, i18next, ZXing |
| Herramientas | pnpm, `node:test` con tsx, fast-check, PGlite, Biome, GitHub Actions |
| Alojamiento | Vercel, Neon y Upstash |

Cómo funciona cada parte, desde buscar libros y tomar portadas prestadas hasta las invitaciones y las cuentas demo, está en [ARCHITECTURE.md](ARCHITECTURE.md) (en inglés).

## Ponerla en marcha

Necesita Node.js 22.20.0 y pnpm 10.34.6.

```sh
pnpm install
```

Después ejecuta cada uno de estos en su propia terminal y abre http://localhost:5173

```sh
pnpm start:db
pnpm start:api
pnpm start:web
```

El escáner necesita una página segura: la cámara funciona en `localhost`, pero no en un móvil que abra la dirección local de tu ordenador.

Para comprobarlo todo:

```sh
pnpm check
pnpm typecheck
pnpm test
```

<details>
<summary><b>Cuenta de admin</b></summary>

En desarrollo, la cuenta de admin entra con el usuario `admin` y la contraseña `Admin1234!`.

En cualquier otro entorno, su contraseña se toma de la variable de entorno `ADMIN_PASSWORD` la primera vez que arranca la API. Sin ella, nadie puede entrar como admin.

</details>

<details>
<summary><b>Documentación de la API (Swagger)</b></summary>

La sirve la API en http://localhost:3000/api/docs

</details>

<details>
<summary><b>Base de datos (Postgres)</b></summary>

`pnpm start:db` ejecuta PGlite, que no necesita instalación, y guarda sus datos en `.pglite`. Para usar un Postgres de verdad, ejecuta `docker compose up -d db`. Los dos escuchan en el puerto 5433, así que solo puede funcionar uno a la vez.

La configuración de desarrollo está en `apps/api/.local.env`.

Las migraciones se ejecutan al arrancar la API. Para crear una, ejecuta `pnpm --filter @owned/database migrate:make nombre_descriptivo` y añádela a `libs/database/src/migrations/index.ts`.

</details>

<details>
<summary><b>Redis</b></summary>

Su url va en la variable de entorno `REDIS_URL`. Sin ella todo se guarda en memoria, lo que basta para desarrollar pero no para funciones serverless. Las tareas en segundo plano también se guardan ahí, así que las pendientes se pierden al parar la API.

Para usar un Redis de verdad en desarrollo, ejecuta `docker compose up -d redis` y pon `REDIS_URL=redis://localhost:6379`. Las tareas corren entonces en BullMQ, dentro de la propia API.

Los tests de BullMQ se saltan salvo que `TEST_REDIS_URL` tenga la url de un Redis.

</details>

<details>
<summary><b>Versiones</b></summary>

Antes de cada push, sube la versión menor con `pnpm version:minor`, o la de parche con `pnpm version:patch` para un arreglo. Actualiza todos los `package.json`, y la web la muestra.

</details>

<details>
<summary><b>Despliegue (Vercel)</b></summary>

Cada push a `main` despliega la web y la API, como indica `vercel.json`. Las tareas en segundo plano corren en un tercer servicio, `worker`: comparte el código de la API, pero Vercel hace privada cualquier función que reciba mensajes de una cola.

Hacen falta estas variables de entorno:

| Variable | Valor |
|---|---|
| `ENV` | `prod` |
| `SECRET` | Un texto aleatorio largo |
| `DATABASE_URL` | Url de una base de datos Postgres |
| `REDIS_URL` | Url de una base de datos Redis |
| `CRON_SECRET` | Un texto aleatorio largo, que Vercel envía al llamar al cron. Sin él, el cron se rechaza |
| `ADMIN_PASSWORD` | Opcional |
| `BACKEND_URL` | Opcional: por defecto, la url de producción del proyecto |
| `VAPID_PUBLIC_KEY` | Opcional, para las notificaciones push: se genera con `npx web-push generate-vapid-keys` |
| `VAPID_PRIVATE_KEY` | Opcional: la clave privada generada junto a la pública. Mantenla en secreto |
| `VAPID_SUBJECT` | Opcional: un contacto para los servicios push, como la url de la web |

</details>

## El nombre

Es la pregunta que te haces en la librería, con un libro en la mano que te suena. Owned? existe para responderla, por eso el nombre conserva la interrogación.

## Licencia

[GNU Affero General Public License v3.0](LICENSE). Copyright (c) 2026 robertojmm. Las versiones hasta la 0.46.0 se publicaron con licencia MIT.
