# Framework SPA with jQuery and Vanilla JS/TS

Monorepo de referencia para sitios SPA sobre paquetes compartidos (`spa-build`, `spa-server`, `jquery-spa-core`, `vanilla-spa-core`, `spa-loading-effect`, `dev-logger`). Incluye el plugin **`jquery.spa-with-method-load-from-jquery.js`** (carga con **`jQuery.load()`**), manifiesto de rutas, **jQuery UI**, **Markdown Shiki** y build con Gulp.

Este repositorio es la base de los plugins SPA jQuery y vanilla que consuman estos paquetes. El código que se edita vive en `src/`. `app/` y `dist/` los genera Gulp.

**Autor:** Antonio Francisco Cutillas García — [AntonyDev](https://antonydev.tech)  
**Licencia:** ISC

---

## Novedades respecto a v4

| Área | v5 |
|---|---|
| Motor de carga | Pipeline en **3 fases**: precarga HTML → mutación síncrona del DOM (View Transition) → scripts y libs |
| Configuración | `defaultSettings` se fusiona con las opciones del proyecto mediante `$.extend` |
| Contenido por vista | `pagesComponents` inyecta fragmentos HTML en contenedores anidados dentro de `#layoutMain` |
| Código resaltado | `MarkdownShikiHtml` genera e inyecta bloques Shiki en `[data-shiki="..."]` |
| Página de inicio | Shell (`home.html`) + componentes (`home-description.html`, `home-demo.html`): introducción al proyecto con accesos a los motores y a las demos |
| Navbar | `actionsNavbar()`, dentro del plugin SPA, abre y cierra el menú principal y el de themes |
| jQuery | Carga por módulo ESM (`isJQueryModule = true`). El fallback CDN → local sigue disponible |
| Tooltips / themes | Carga ordenada: libs jQuery UI → themes → scripts (`tooltips.js`) |

La vista de inicio presenta el proyecto: `src/pages/home.html`, `src/pages-components/home-description.html` y `src/pages-components/home-demo.html`. El plugin v6 se documenta en `engine/jquery-spa-core` (`src/pages/engine/jquery-spa-core/`) y el motor vanilla en `engine/vanilla-spa-core` (`src/pages/engine/vanilla-spa-core/`). Las dos páginas llevan el código fuente del motor en bloques Markdown.

---

## Características del plugin

| Área | Detalle |
|---|---|
| Carga de vistas | `$(selector).load(url)` sobre `route.components`, `route.pagesComponents` y `route.MarkdownShikiHtml` |
| Rutas | Lazy loading con `import()` + caché en `Map`; manifiesto `{ id, path, file }` |
| Navegación | `history.pushState` / `popstate`; enlaces `a[data-id]` y `a[data-route]`; `routeFile` en el state |
| Metadatos | `pageTitle`, `headerTitle`, `favicon`, CSS y JS por ruta |
| jQuery UI | `libs` + `libLoader`; draggable, navbar, cambio de themes dinámico |
| Extras | View Transitions API, Markdown Shiki, reescritura de URLs inyectadas, 404 integrada |
| Eventos | `spa:route-loaded`, `spa:first-route-loaded`, `spa:route-load-error` |

### Pipeline de carga por ruta

1. **Fase 1 — Precarga** (`preloadRouteContent`): descarga en paralelo el HTML de `components`, `pagesComponents` y `MarkdownShikiHtml` con `.load()`, fuera de la View Transition.
2. **Fase 2 — Mutación síncrona** (`applyPreloadedContent`): inyecta el HTML precargado en orden de dependencia (components → `actionsNavbar()` → pagesComponents → Markdown Shiki) dentro de `document.startViewTransition`.
3. **Fase 3 — Metadatos async** (`applyRouteMetaAsync`): carga `libs` jQuery UI, inicializa themes y draggables, y ejecuta los scripts de la ruta.

---

## Tecnologías

| Herramienta | Versión | Rol |
|---|---|---|
| jQuery | 4.x | Biblioteca principal y método `.load()` |
| jQuery UI | 1.14.x | Widgets e interacciones (carga bajo demanda) |
| Sass (Dart) | 1.x | Preprocesador CSS |
| Gulp | 5.x | Pipeline de build (`src/` → `app/` → `dist/`) |
| Express | 5.x | Servidor de desarrollo y preview |
| BrowserSync | 3.x | Live reload |
| Shiki | 4.x | Resaltado de código (Markdown Shiki) |
| markdown-it | 14.x | Parser Markdown para generación Shiki |
| sharp | 0.34.x | Optimización de imágenes |
| pnpm | 11.x | Gestor de paquetes |
| Node.js | ESM | Runtime (`"type": "module"`) |

---

## Requisitos previos

- **Node.js** ≥ 24 — la versión exacta está en `.nvmrc` (`nvm use` la lee solo). Coincide con la del VPS.
- **pnpm** ≥ 11 — `npm install -g pnpm`. El campo `packageManager` de `package.json` fija la versión exacta; con Corepack basta `corepack enable`.
- **php-cgi** y la extensión **mysqli** (`php8.3-cgi`, `php8.3-mysql`) — la página MySQL llama a `app/services/mysql/query.php` también en desarrollo
- **Docker** — MySQL local del proyecto (`docker compose up -d`), publicado en el puerto **3307**

---

## Instalación

```bash
pnpm install
```

---

## Comandos

| Comando | Descripción |
|---|---|
| `pnpm dev` | Vacía `app/` y `src/markdown-shiki/`, regenera todo desde `src/`, arranca watch + servidor y abre el navegador |
| `pnpm dev:watch` | Observa `src/` y sincroniza `app/`. No resetea ni levanta el servidor |
| `pnpm reset` | Vacía `app/` y `src/markdown-shiki/`. No vuelve a copiar ni compilar |
| `pnpm refresh` | Vacía y vuelve a copiar/compilar `src/` → `app/`, sin quedar a la escucha |
| `pnpm serve:dev` | Levanta Express + BrowserSync sobre `app/` ya generado |
| `pnpm server` | Alias de `serve:dev` |
| `pnpm stop:dev` | Cierra el servidor de desarrollo de este proyecto si sigue en marcha |
| `pnpm stop:preview` | Cierra el servidor de preview de este proyecto si sigue en marcha |
| `pnpm code-highlight` | Genera los bloques HTML de Shiki en `src/markdown-shiki/` |
| `pnpm convert-images` | Convierte las capturas PNG de `src/assets/img/clase-*` a AVIF |
| `pnpm build` | Limpia `dist/`, `app/` y markdown-shiki, regenera `app/` y minifica a `dist/` |
| `pnpm test` | Ejecuta los tests del API, de `spa-server`, de `spa-build`, del `dev-logger`, de `jquery-spa-core`, de `vanilla-spa-core` y de `spa-loading-effect` (con DOM de `jsdom`) con `node:test` |
| `pnpm typecheck` | Chequea los tipos de todo el proyecto con el `tsc` de la raíz y `jsconfig.json`. Hoy reporta errores preexistentes: no es un gate |
| `pnpm preview` | Sirve `dist/` en local y abre el navegador. El puerto de `.env` es el de partida |
| `pnpm add:ts-nocheck` | Añade `// @ts-nocheck` a los JS de desarrollo que lo necesiten |

### Variables de entorno

Los `.env` con secretos no se versionan (`.gitignore` ignora `.env` y `.env.*`). Sí se versionan `.env.example` y `.env.production.example`. La guía completa de archivos, precedencia y despliegue está en `references/env-files.md`.

El servidor de desarrollo lee la base, los puertos de partida y el watch desde `.env`:

```dotenv
SITE_BASE=
DEV_SERVER_PORT=9876        # Puerto de partida del servidor dev (BrowserSync)
PREVIEW_SERVER_PORT=8765    # Puerto de partida del servidor preview
CHOKIDAR_USEPOLLING=false   # true en WSL/Docker si el watch falla
CHOKIDAR_INTERVAL=250       # Intervalo de polling en ms
```

`DEV_SERVER_PORT` y `PREVIEW_SERVER_PORT` son el puerto de partida. Si está ocupado, el servidor prueba el siguiente (+1, hasta 20) y lo avisa por consola. `pnpm stop:dev` y `pnpm stop:preview` solo cierran el proceso de este directorio.

MySQL local (Docker, puerto **3307**) también va en ese `.env`. La plantilla está en `.env.example`:

```dotenv
MYSQL_ROOT_PASSWORD=
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3307
MYSQL_USER=framework_spa_user
MYSQL_PASSWORD=
MYSQL_DATABASE=framework_spa_with_jquery_and_vanilla
```

Producción usa otro archivo, `.env.production`. La plantilla versionada es `.env.production.example`: mismas claves `MYSQL_*`, más `API_HOST` y `API_PORT` (`3300`), con el MySQL del VPS en el **3306**, no el 3307 de Docker. `deploy.sh` copia ese archivo al VPS con el nombre `.env`, al web root de PHP y a `/opt/jquery-and-vanilla-node-api/.env`. El `jquery-node` legado del sitio v5 conserva su propio `.env` en `/opt/jquery-node-api/.env`.

---

## URL base

Este demo se publica **bajo subcarpeta** en `mis-frameworks-spa.antonydev.tech`. La raíz del subdominio queda reservada para un `index.html` de hub (otro despliegue).

| Entorno | URL |
|---|---|
| Desarrollo | [http://localhost:9876/framework-spa-with-jquery-and-vanilla/](http://localhost:9876/framework-spa-with-jquery-and-vanilla/) |
| Preview | [http://localhost:8765/framework-spa-with-jquery-and-vanilla/](http://localhost:8765/framework-spa-with-jquery-and-vanilla/) |
| Producción | [https://mis-frameworks-spa.antonydev.tech/framework-spa-with-jquery-and-vanilla/](https://mis-frameworks-spa.antonydev.tech/framework-spa-with-jquery-and-vanilla/) |

En `.env`:

```dotenv
SITE_BASE=/framework-spa-with-jquery-and-vanilla
```

El prefijo empieza por `/` y no lleva `/` final. Si copias el framework como **plantilla bajo otra ruta**, cambia `SITE_BASE` (por ejemplo `/mis-plugins-spa/mi-proyecto`).

Ese prefijo se escribe una sola vez, en `.env`, como `SITE_BASE`. En Node lo resuelve `@antonydevtech/spa-server` (`packages/spa-server/src/site-base.js`); Gulp lo copia a `app/config/site-base.js` para el navegador. `src/config/site-base.js` es solo un reexport para `paths.js` en `src/`. En el navegador también sale de `<base href>`. `index.html` y `.htaccess` llevan el marcador `%SITE_BASE%`: el dev server lo sustituye al servir y `pnpm build` lo deja resuelto en `dist/`. Tras cambiar `SITE_BASE`, ejecuta `pnpm refresh` o `pnpm build`.

---

## Motores y arranque

El proyecto elige un motor con `SPA_ENGINE` en `.env` (`jquery` o `vanilla`). Si tiene valor, gana sobre `spa.config.js` → `engine` (default `'jquery'`). Si falta o está vacía, manda el config. Son excluyentes: `pnpm refresh`/`pnpm build` publican solo el elegido. Cambiar el motor exige reiniciar `pnpm dev` y volver a generar `app/` o `dist/`.

| Motor | Paquete | Entrada | Runtime publicado |
|---|---|---|---|
| `jquery` | `@antonydevtech/jquery-spa-core` | `src/engines/jquery/main.js` | `app/framework/jquery-spa-core/` + `app/engines/jquery/` |
| `vanilla` | `@antonydevtech/vanilla-spa-core` | `src/engines/vanilla/main.js` | `app/framework/vanilla-spa-core/` + `app/engines/vanilla/` |

El **loader** inicial (`@antonydevtech/spa-loading-effect`) es común y se publica en `app/framework/spa-loading-effect/`.

El **logger** de desarrollo (`@antonydevtech/dev-logger`) se publica en `app/framework/dev-logger/` y el import map lo resuelve como `@antonydevtech/dev-logger`. `jquery-spa-core`, `vanilla-spa-core`, `spa-server` y `src/` lo usan con scope y versión por archivo. En `pnpm build`, `publishDevLoggerNoop` reemplaza `dist/app/framework/dev-logger/index.js` por el no-op `index.prod.js` y borra `index.prod.js`, `levels.js` y `renderers.js`; en producción solo sobreviven `warn` y `error` con prefijo `[scope]`, y `app/` conserva el logger completo para desarrollo.

Los scripts clásicos de `src/` (`.cjs.js` y `tooltips.js`) no pueden importar un paquete ESM. El shell carga `app/framework/dev-logger/global.js` en cada bloque de motor, después del import map y antes del entry; el archivo publica `globalThis.DevLogger`, y los clásicos crean su logger con `globalThis.DevLogger.createLogger({ scope, version })`. En `dist/`, el puente sigue cargándose y resuelve el no-op; los clásicos no cambian su modo de carga.

`index.html` guarda bloques `@engine:*` por motor con su import map y su entry (jQuery añade un bloque para los themes de jQuery UI). El crudo no se sirve: el dev server y `minifyRootIndex` dejan solo los bloques del motor elegido con `resolveEngineShell` (`packages/spa-server/src/engine-shell.js`).

Bloque jQuery:

```html
<script type="importmap">
{
    "imports": {
        "@antonydevtech/jquery-spa-core": "./app/framework/jquery-spa-core/start.js",
        "@antonydevtech/jquery-spa-core/": "./app/framework/jquery-spa-core/",
        "@antonydevtech/spa-loading-effect": "./app/framework/spa-loading-effect/effect-loading-page.js",
        "@antonydevtech/dev-logger": "./app/framework/dev-logger/index.js"
    }
}
</script>

<script type="module" src="app/framework/dev-logger/global.js"></script>
<script type="module" src="app/engines/jquery/main.js"></script>
```

Bloque vanilla:

```html
<script type="importmap">
{
    "imports": {
        "@antonydevtech/vanilla-spa-core": "./app/framework/vanilla-spa-core/start.js",
        "@antonydevtech/vanilla-spa-core/": "./app/framework/vanilla-spa-core/",
        "@antonydevtech/spa-loading-effect": "./app/framework/spa-loading-effect/effect-loading-page.js",
        "@antonydevtech/dev-logger": "./app/framework/dev-logger/index.js"
    }
}
</script>

<script type="module" src="app/framework/dev-logger/global.js"></script>
<script type="module" src="app/engines/vanilla/main.js"></script>
```

`src/engines/jquery/main.js` aplica el loader, reexporta `base` y delega en `start()`:

```javascript
import { effectLoadingPage } from '@antonydevtech/spa-loading-effect';
import { start } from '@antonydevtech/jquery-spa-core';
import { spa } from './spa.js';

effectLoadingPage();

start({ isJQueryModule: true, initSpa: spa });
```

Con `isJQueryModule: true`, el core carga jQuery ESM, registra el plugin, llama a `spa()` y precarga jQuery UI tras `window` `load`. Con `false`, usa fallback CDN → local.

`src/engines/vanilla/main.js` hace lo mismo con `start({ initSpa: spa })`; su `spa()` pasa `routeManifest`, `routeModulesBase` y `base` a `spaLoaderContentHtml()`.

La configuración del sitio está en `src/engines/<engine>/spa.js`. El de jQuery importa `loadJQueryUILib` desde el map del core; el de vanilla no usa jQuery y `libs` de cada ruta se ignora (spec futura).

`defaultSettings` del plugin deja `routeManifest` vacío, `draggable` en `false` y `libLoader` en `null`. `$.extend` las sustituye por las opciones del proyecto.

### Opciones de configuración

| Opción | Descripción |
|---|---|
| `routeManifest` | Array `{ id, path, file }` para lazy loading |
| `routeModulesBase` | Ruta base de los módulos de ruta (`import()`). En desarrollo apunta a `app/routes` |
| `base` | Prefijo URL de la aplicación |
| `draggable` | Habilita `.draggable()` en elementos con clase `.draggable` |
| `libLoader` | Función async `(name) => void` para cargar widgets jQuery UI |

### Propiedades de cada ruta (`Route`)

`id`, `path`, `pageTitle`, `headerTitle`, `favicon`, `components`, `pagesComponents`, `MarkdownShikiHtml`, `styles`, `scripts`, `libs`.

Los tipos JSDoc del sitio viven en `types/` (`Route` en `route.d.js`, opciones del plugin en `config-options-spa.d.js`). Cada paquete del workspace lleva los suyos en `packages/<paquete>/types/`.

#### `components`

Mapa `selector → URL` de fragmentos del layout (`#layoutHeader`, `#layoutNavbar`, `#layoutMain`, `#layoutFooter`, …).

#### `pagesComponents`

Array `{ url, target }` que inyecta HTML dentro del shell de la página, por ejemplo `[data-component-page="homeDescription"]`.

#### `MarkdownShikiHtml`

Array con `fileName`, `fileExtension`, `urlInput`, `urlOutput` y `target` (`[data-shiki="..."]`). Gulp genera el HTML resaltado y el plugin lo inyecta después de los `pagesComponents`.

`path` del manifiesto y `path` del módulo de ruta tienen que ser el mismo valor. Si no coinciden, `pushState` escribe una URL distinta de la que resuelve el manifiesto.

---

## Rutas incluidas

| ID | Path |
|---|---|
| `home` | `/` |
| `jquerySpaCorePage` | `/engine/jquery-spa-core` |
| `vanillaSpaCorePage` | `/engine/vanilla-spa-core` |
| `htmlPage` | `/demos/frontend/html5` |
| `cssPage` | `/demos/frontend/css3` |
| `javascriptPage` | `/demos/frontend/javascript` |
| `jqueryPage` | `/demos/frontend/jquery` |
| `jqueryUiPage` | `/demos/frontend/jquery-ui` |
| `reactPage` | `/demos/frontend/react` |
| `astroPage` | `/demos/frontend/astro` |
| `phpPage` | `/demos/backend/php` |
| `phpMysqlPage` | `/demos/backend/php-con-mysql` |
| `nodeExpressPage` | `/demos/backend/node-express` |
| `nodeMysqlPage` | `/demos/backend/node-mysql` |
| `404NotFoundPage` | `/404` |

Las rutas `engine/*` son documentación de cada motor y salen en el menú con cualquier `SPA_ENGINE`. Las URLs `stack/*` anteriores ya no existen y caen en la ruta 404.

---

## Estructura del proyecto

```
framework-spa-with-jquery-and-vanilla-js-ts/
│
├── index.html                        # Shell: <base>, bloques @engine:* y #layout
├── src/                              # Código fuente (origen de verdad)
│   ├── engines/                      # Plantilla del motor elegido: <engine>/main.js + <engine>/spa.js
│   ├── plugins/
│   │   └── actions-navbars-with-jquery-jquery-ui/  # ejemplo; no lo usa main.js
│   ├── routes/                       # paths.js, manifiesto y un módulo por ruta
│   ├── pages/                        # Shell HTML por vista
│   ├── pages-components/             # Fragmentos inyectados en cada vista
│   ├── components/                   # Header, navbar, footer y botones
│   ├── scripts/                      # JS por página (Gulp lo publica en app/js)
│   ├── scss/                         # Estilos (globals + páginas)
│   ├── assets/                       # Imágenes, fuentes y favicons (Gulp lo publica en app/assets)
│   │   └── img/logos/                # Logos del stack (header, navbar y footer) y favicon en assets/favicon/
│   ├── markdown-shiki/               # HTML Shiki generado (no editar a mano)
│   └── services/                     # PHP opcional de la demo MySQL (load-env.php, mysql/query.php)
│
├── app/                              # Copia de desarrollo generada por Gulp
├── dist/                             # Build de producción minificado
├── docker/mysql/init/                # SQL del primer arranque del contenedor local
├── docker-compose.yml                # MySQL 8.4 local, puerto 3307
├── types/                            # Tipos JSDoc del dominio del sitio (rutas, plugin…)
├── specs/                            # Specs ODD por funcionalidad (01..23)
├── odd/tasks/                        # Seguimiento de tareas ODD de las funcionalidades grandes
├── references/plan/                  # Planes y guías (publicar en npm, home y motores, scope npm)
├── references/env-files.md           # Guía de variables de entorno y archivos .env
├── api/                              # Runtime Node opcional (health, MySQL, tareas)
├── infra/                            # systemd, nginx (subdominio mis-frameworks-spa) y provision del API
├── packages/spa-server/              # @antonydevtech/spa-server: dev, preview y SITE_BASE
├── packages/spa-build/               # @antonydevtech/spa-build: Gulp, Shiki, types/
├── packages/jquery-spa-core/             # @antonydevtech/jquery-spa-core → app/framework/jquery-spa-core/, types/
├── packages/vanilla-spa-core/        # @antonydevtech/vanilla-spa-core → app/framework/vanilla-spa-core/, types/
├── packages/spa-loading-effect/      # @antonydevtech/spa-loading-effect → app/framework/, types/
├── packages/dev-logger/              # @antonydevtech/dev-logger → app/framework/dev-logger/, types/
├── spa.config.js                     # Carpetas, framework.* y vendors (plantilla: .example)
└── gulpfile.js                       # Registro fino: dotenv + spa.config + @antonydevtech/spa-build
```

---

## Pipeline de build

El motor está en **`@antonydevtech/spa-build`** (`packages/spa-build/`). El proyecto solo declara rutas y vendors en **`spa.config.js`** (copiar desde `spa.config.js.example`). El `gulpfile.js` de la raíz carga `.env`, importa ese config y registra las tareas del paquete. Puertos y `SITE_BASE` siguen en `.env`.

1. **`pnpm dev`** — Gulp limpia, copia y compila `src/` → `app/`, regenera Shiki al cambiar SCSS y BrowserSync recarga.
2. **`pnpm code-highlight`** — `@antonydevtech/spa-build` genera bloques Shiki en `src/markdown-shiki/` (entradas `MarkdownShikiHtml` de las rutas).
3. **`pnpm build`** — Limpia `dist/`, regenera `app/` y minifica HTML, CSS y JS hacia `dist/`. Al final, el logger de desarrollo se reemplaza por el no-op de producción.
4. **`pnpm preview`** — Sirve `dist/` con fallback SPA.

`copyEngine` publica `src/engines/<engine>/` en `app/engines/<engine>/`. `copyFrameworkJquerySpaCore` + `copyVendorModules` publican el árbol jQuery en `app/framework/jquery-spa-core/`; `copyFrameworkVanillaSpaCore` publica el vanilla en `app/framework/vanilla-spa-core/`. Solo corre la rama del `engine` elegido. El módulo ESM de jQuery y los widgets UI de `node_modules` se copian dentro del árbol jQuery (`spa.config.js` → `framework` y `vendor`). No se editan a mano en `app/`.

---

## API y services opcionales

`api/` y `src/services/` son código del proyecto, no del framework. Un proyecto frontend-only no los necesita.

- Si existe `api/src/app.js` y exporta `createApp()`, `packages/spa-server/src/dev-server.js` monta la app en `{SITE_BASE}/api` (con `SITE_BASE` vacío, `/api`). Sin el archivo, `pnpm dev` arranca sin `/api`.
- Si el archivo existe pero no exporta `createApp()`, el arranque falla con un mensaje que nombra el archivo y el contrato.
- `api/src/app.js` es también el entrypoint de producción (`api/src/server.js`, puerto `3300`).
- `src/services/` se copia a `app/services/` solo si existe; el handler PHP solo ejecuta archivos `.php` existentes.
- Un starter con backend incluye `api/`, `src/services/`, PHP/MySQL y las dependencias `express` y `mysql2`. Uno frontend-only no incluye `demos/backend/*` ni sus enlaces.

---

## Consulta MySQL

La página `demos/backend/php-con-mysql` no abre MySQL desde el navegador. El formulario hace `POST` a `app/services/mysql/query.php` con `{ "sql": "..." }` y pinta el JSON.

`demos/backend/php` hace `POST` a `app/services/php/validate.php`. Ese PHP no usa base de datos y responde igual en `pnpm dev`, en preview y en el VPS.

`demos/backend/node-express` consume `api/tasks` y `demos/backend/node-mysql` consume `api/mysql/query`, ambos relativos al `<base>`. Los routers viven en `api/src/` y los compone `api/src/app.js`; `pnpm dev` monta esa app en `/api` (con `SITE_BASE` vacío) si existe. El mismo proceso, en `127.0.0.1:3300`, lo levanta systemd (`jquery-and-vanilla-node`) en el VPS. Nginx en `mis-frameworks-spa.antonydev.tech` proxya `/api/` hacia ese puerto (`infra/nginx/mis-frameworks-spa.antonydev.tech-api.conf`). El `jquery-node` legado del sitio v5 sigue en `127.0.0.1:3200`. `pnpm preview` no monta `/api`: esas páginas muestran el fallo en el DOM.

Ese PHP es el mismo en desarrollo y en el VPS. Sin el proceso Node, un `POST` a `api/mysql/query` cae en `index.html` y responde **405** con HTML.

Solo se admiten lecturas (`SELECT`, `SHOW`, `DESCRIBE`, `EXPLAIN`, `WITH`), una sentencia, sin `INTO OUTFILE` ni `LOAD DATA`. La respuesta muestra como máximo 200 filas.

Hay dos MySQL distintos:

| | Local | VPS |
|---|---|---|
| Proceso | Contenedor `framework-spa-with-jquery-and-vanilla-mysql` (`docker compose up -d`) | El MySQL del sistema del VPS (el mismo servidor del curso EscuelaIT) |
| Puerto | **3307** | **3306** |
| Base | `framework_spa_with_jquery_and_vanilla` | `framework_spa_with_jquery_and_vanilla` |
| Usuario | `framework_spa_user` | `framework_spa_user` (propio de este demo) |
| Credenciales | `.env` | `.env.production`, subido como `.env` |

La base del curso, `jquery_escuelait_classicmodels`, no se usa aquí. En local, el entrypoint de Docker crea la base y el usuario con `MYSQL_DATABASE`, `MYSQL_USER` y `MYSQL_PASSWORD`, y el seed de `docker/mysql/init/01-stacks.sql` crea `stacks` con siete filas. En el VPS, `infra/provision/provision-mysql-database.sh` crea la base, el usuario con `SELECT` en `localhost` y `127.0.0.1`, y aplica el mismo seed. La base y el usuario legacy `jquery_mis_plugins_spa` / `jquery_user` no se tocan.

`src/services/load-env.php` busca el `.env` subiendo carpetas desde el PHP. En el sitio publicado lo encuentra junto al `index.html`.

---

## Despliegue (Nginx)

```bash
./deploy.sh
```

`deploy.sh` está en `.gitignore` (IP y rutas del VPS) y no forma parte del repositorio. Hace tres pasos:

1. `pnpm run build` (con `SITE_BASE=/framework-spa-with-jquery-and-vanilla` en `.env`) y sube `dist/` a `/var/www/mis-frameworks-spa.antonydev.tech/framework-spa-with-jquery-and-vanilla/`. El `rsync --delete` excluye `.env` para no borrarlo.
2. `pnpm --filter jquery-and-vanilla-node-api deploy .deploy-api --prod` arma el artefacto del API con sus `node_modules` ya resueltos desde el `pnpm-lock.yaml` del workspace, y lo sube a `/opt/jquery-and-vanilla-node-api`. El VPS no ejecuta pnpm: recibe las mismas versiones que se probaron en local.
3. Si existe `.env.production`, lo sube a esos directorios con el nombre `.env`, modo `640` y grupo `www-data`. Si el archivo no existe, avisa y deja el `.env` remoto como esté. Después reinicia `jquery-and-vanilla-node`; el `jquery-node` legado del sitio v5 no se toca.

Antes del primer deploy hay que ejecutar `bash infra/provision/provision-jquery-and-vanilla-node-api.sh` y verificar `curl http://127.0.0.1:3300/health`. El provision del `jquery-node` legado queda como referencia y no se ejecuta para este API.

PHP-FPM corre como `www-data`. Con dueño `root:root` no puede leer el `.env`, ignora `MYSQL_PORT=3306` y prueba el **3307**. En el VPS nadie escucha ahí y MySQL responde `Connection refused`.

El bloque que sirve el sitio usa `root`. Así `$request_filename` apunta al PHP de `app/services/`. Con `alias`, esa variable deja de coincidir con el archivo.

Site file versionado: `infra/nginx/mis-frameworks-spa.antonydev.tech.conf` (SPA + PHP-FPM + `deny` de `.env`). Fragmento API: `infra/nginx/mis-frameworks-spa.antonydev.tech-api.conf`. Fusionar con el bloque SSL que dejó Certbot en el VPS, copiar el snippet a `/etc/nginx/snippets/`, `nginx -t` y recargar.

`infra/nginx/jquery.antonydev.tech.conf` documenta **otro dominio** en el mismo VPS; no sirve este framework.

---

## Eventos personalizados

| Evento | Cuándo se emite |
|---|---|
| `spa:route-loaded` | Tras renderizar una ruta (`detail.id`, `detail.path`) |
| `spa:first-route-loaded` | Primera ruta cargada con éxito (desbloquea el loader) |
| `spa:route-load-error` | Error en carga de ruta (`detail.source`, `detail.message`) |

El loader inicial (`effect-loading-page.js`) escucha los dos últimos y aplica un timeout de 6 s como fallback.

Las convenciones para quien edite el código están en [AGENTS.md](./AGENTS.md).
