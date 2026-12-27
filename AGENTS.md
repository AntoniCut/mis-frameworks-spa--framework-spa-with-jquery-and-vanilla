# AGENTS.md

Guía para agentes que editen este repositorio. El README describe el producto; este archivo dice cómo cambiarlo sin romper el pipeline.

## Qué es este repo

Monorepo **framework-spa-with-jquery-and-vanilla-js-ts**: paquetes compartidos (`spa-build`, `spa-server`, `jquery-spa-core`, `vanilla-spa-core`, `spa-loading-effect`, `dev-logger`) y un sitio demo con el plugin **jQuery SPA with Method Load from jQuery v6**. Sirve de plantilla para futuros SPA jQuery o vanilla que consuman esos paquetes. Un cambio en un paquete, el navbar, el servidor o Gulp afecta a todos los consumidores: mantenlo genérico y no lo ates a una sola vista.

## Forma de trabajo (ODD)

Todo cambio de este repo sigue **ODD (Organic Driven Development)**. El orden es:

1. **Spec primero.** Cada funcionalidad o cambio de comportamiento se define en `specs/NN-slug.md` antes de escribir código. La spec fija objetivo, alcance, criterios de aceptación, decisiones y riesgos.
2. **Rama siempre.** El trabajo se hace en una rama desde `main` (`feat/...`, `fix/...`, `chore/...`, `docs/...`). `main` se mantiene limpia. Un cambio documental pedido explícitamente puede aplicarse directo en `main`.
3. **Plan en `references/plan/`.** El plan de implementación de cada funcionalidad vive en `references/plan/NN-slug.md`. Todos los planes de este proyecto se guardan ahí; no se dejan planes sueltos en `references/`.
4. **Seguimiento ODD.** Las funcionalidades grandes se siguen en `odd/tasks/NN-slug.md`, con specs `S#`, tareas `T#` y un log `L#` con el pedido original, las decisiones y la evidencia.
5. **Una unidad a la vez.** Cada unidad funcional se implementa y verifica antes de pasar a la siguiente.
6. **Commit y PR.** Al terminar una unidad, el agente informa el nombre del commit; el usuario revisa el diff y commitea. Al cerrar la implementación, informa también el nombre y la descripción de la PR. Por defecto el agente no commitea, no hace push y no abre la PR: solo lo hace si el usuario lo pide explícitamente.
7. **Preguntar antes de asumir.** Ante una duda de alcance, producto o una implementación de riesgo, el agente pregunta y espera. No asume credenciales, permisos, despliegues, migraciones ni operaciones destructivas.
8. **Secretos y entorno.** No se commitean `.env`, `.env.production`, `api/.env`, `deploy.sh` ni credenciales. Los `.example` solo llevan placeholders. No se imprimen secretos en logs, docs, commits ni respuestas. La guía de archivos de entorno está en `references/env-files.md`.

## Dónde se edita

| Carpeta | Trato |
|---|---|
| `src/` | Origen de verdad. Aquí va el código nuevo; las plantillas de motor viven en `src/engines/<engine>/` |
| `index.html`, `gulpfile.js`, `spa.config.js`, `packages/spa-server/`, `packages/spa-build/`, `packages/jquery-spa-core/`, `packages/vanilla-spa-core/`, `packages/spa-loading-effect/`, `packages/dev-logger/`, `api/`, `infra/`, `types/` | Se editan cuando el cambio lo pide |
| `app/` | Salida de Gulp. No se edita a mano |
| `dist/` | Build de producción. No se edita a mano |
| `src/markdown-shiki/` | HTML generado por `pnpm code-highlight`. Se regenera, no se reescribe |
| `packages/jquery-spa-core/src/libs/` | Loaders escritos a mano: se editan con las convenciones del repo. Los vendors minificados (`*.min.js`) y `libs/jquery-ui/` no se reformatean ni se comentan |
| `specs/`, `odd/tasks/`, `references/plan/`, `references/env-files.md` | Specs, seguimiento ODD, planes y guía de variables de entorno. Se versionan y se actualizan al cambiar la funcionalidad que describen |
| `references/docs/` | Guías de procedimiento, como `01-como-hacer-una-release.md` y `02-comandos-para-publicar-en-npm.md`. Se actualizan al cambiar el proceso que describen |
| `prompts/`, `workflow/` | Notas locales (ignoradas por git). No forman parte del producto |

Tras tocar `src/`, el navegador lee `app/`. Hay que correr `pnpm refresh` o tener `pnpm dev` en marcha para ver el cambio.

El **motor** se elige con `SPA_ENGINE` en `.env` (`jquery` o `vanilla`). Si tiene valor, gana sobre `spa.config.js` → `engine` (default `'jquery'`). Los dos son excluyentes: dev/build publican solo el elegido. Cambiar el motor exige reiniciar `pnpm dev` para que Gulp y el servidor recarguen la configuración, y volver a generar `app/` o `dist/`.

## URL base

El prefijo público vive en `.env` como `SITE_BASE` (plantilla en `.env.example`). No lo hardcodees.

- **Este demo en producción** vive en **`https://mis-frameworks-spa.antonydev.tech/framework-spa-with-jquery-and-vanilla/`** con `SITE_BASE=/framework-spa-with-jquery-and-vanilla` (sin `/` final). La **raíz** del subdominio (`https://mis-frameworks-spa.antonydev.tech/`) es un hub aparte (`index.html` en el web root; pendiente). Desarrollo: `http://localhost:9876/` con el mismo `SITE_BASE` del `.env`.
- **Plantillas bajo subcarpeta** (v6 clásico, curso, otro path): `SITE_BASE=/mis-plugins-spa/mi-proyecto` (empieza por `/`, sin `/` final).
- Node lo lee con `@antonydevtech/spa-server/site-base.js` (canónico en `packages/spa-server/`). `src/config/site-base.js` reexporta para `src/routes/paths.js`. `@antonydevtech/spa-build` copia el módulo a `app/config/` según `spa.config.js` → `siteBase`. El `gulpfile.js` raíz y los scripts del paquete build cargan `dotenv/config` antes de importar `base`.
- El navegador lo deduce de `<base href>` (`document.baseURI`). `index.html` guarda el marcador `%SITE_BASE%/`. Con base vacía queda `<base href="/">`.
- Sass usa `$base: site-base();`. `@antonydevtech/spa-build` registra esa función con el valor del `.env`.
- `.htaccess` también lleva `%SITE_BASE%`. `htaccessToDist` escribe el valor real en `dist/.htaccess`.

`src/routes/paths.js` reexporta `base`. `routeModulesBase` en `src/engines/jquery/spa.js` y `src/engines/vanilla/spa.js` apunta a `${base}/app/routes` porque el navegador importa los módulos ya copiados.

`DEV_SERVER_PORT` y `PREVIEW_SERVER_PORT` son puertos de partida. Si están ocupados, el servidor prueba los 19 siguientes. `pnpm stop:dev` y `pnpm stop:preview` solo matan el proceso cuyo `cwd` es este proyecto.

## Infra y Nginx

- **Framework (este repo):** `infra/nginx/mis-frameworks-spa.antonydev.tech.conf` y `mis-frameworks-spa.antonydev.tech-api.conf` (`/framework-spa-with-jquery-and-vanilla/api/` → `127.0.0.1:3300`). El `3200` queda para el `jquery-node` legado del sitio v5. Web root en el VPS: `/var/www/mis-frameworks-spa.antonydev.tech`; el build de este demo va en la subcarpeta `framework-spa-with-jquery-and-vanilla/`.
- **`jquery.antonydev.tech.conf`** en `infra/nginx/` es referencia del **otro dominio** (Astro, v4, udemy, escuelait). No despliega este framework; no borrarlo si ese sitio sigue en el mismo VPS.
- No versionar fragmentos nginx obsoletos bajo path largo en `jquery.antonydev.tech`; el API del demo va solo en el subdominio.

## Añadir o cambiar una ruta

1. Crear o editar el módulo en `src/routes/route-*.js` y exportar un objeto `Route`.
2. Registrar `{ id, path, file }` en `src/routes/route-manifest.js`.
3. `path` del manifiesto y `route.path` del módulo tienen que ser idénticos. `file` es el nombre del módulo sin `.js`.
4. El shell va en `src/pages/`, los fragmentos en `src/pages-components/`, los estilos en `src/scss/pages/` y los scripts en `src/scripts/pages/`.
5. Las URLs de la ruta salen de `paths` en `src/routes/paths.js`. Apuntan a `app/`, no a `src/`.
6. Si la ruta declara `MarkdownShikiHtml`, regenerar con `pnpm code-highlight`.
7. Los `path` se agrupan por tipo: `engine/<motor>` para la documentación de cada motor, `demos/frontend/<tema>` y `demos/backend/<tema>` para las demos. Las carpetas de `src/pages/` no siguen ese árbol: las demos viven bajo `stack/` y las páginas de motor bajo `engine/`.
8. Una ruta nueva con entrada de menú se añade también a `src/components/layout/layout-navbar.html` y a `src/components/layout/layout-footer.html`, en el grupo que le toca (Engines, Demos Frontend o Demos Backend).

Los tipos del **proyecto** están en `types/route.d.js`, `types/route-manifest.d.js` y `types/config-options-spa.d.js`. Los de cada paquete en `packages/<paquete>/types/` (mismo nivel que `src/`). Un campo nuevo del dominio se documenta con `@typedef` antes de usarlo.

## Plugin y arranque

- El **motor** se elige con `SPA_ENGINE` en `.env` (`jquery` o `vanilla`). Si esa variable tiene valor, gana. Si falta o está vacía, manda `spa.config.js` → `engine` (default `'jquery'`). Son excluyentes: `pnpm refresh`/`pnpm build` copian solo el elegido a `app/engines/<engine>/` y `app/framework/`. Cambiar el motor exige reiniciar `pnpm dev` y volver a generar `app/` o `dist/`.
- `src/engines/jquery/` usa **`@antonydevtech/jquery-spa-core`** (`packages/jquery-spa-core/`). Runtime en **`app/framework/jquery-spa-core/`** tras `pnpm refresh` (`copyFrameworkJquerySpaCore` + `copyVendorModules` para jQuery y jQuery UI).
- `src/engines/vanilla/` usa **`@antonydevtech/vanilla-spa-core`** (`packages/vanilla-spa-core/`). Runtime en **`app/framework/vanilla-spa-core/`** tras `pnpm refresh` (`copyFrameworkVanillaSpaCore`). En vanilla no se copian vendors de jQuery y `libs` se ignora.
- El loader inicial es **`@antonydevtech/spa-loading-effect`** (`packages/spa-loading-effect/`). Runtime en **`app/framework/spa-loading-effect/`** tras `pnpm refresh` (`copyFrameworkSpaLoadingEffect`). No existe `src/effects/` ni copia a `app/effects/`.
- El logger de desarrollo es **`@antonydevtech/dev-logger`** (`packages/dev-logger/`). Runtime en **`app/framework/dev-logger/`** tras `pnpm refresh` (`copyFrameworkDevLogger`). `jquery-spa-core`, `vanilla-spa-core`, `spa-loading-effect`, `spa-server` y `src/` crean un logger por archivo con su `scope` y `version`. En `pnpm build`, la tarea `publishDevLoggerNoop` reemplaza `dist/app/framework/dev-logger/index.js` por el no-op `index.prod.js` y borra `index.prod.js`, `levels.js` y `renderers.js`; `app/` conserva el logger completo. La señal es la tarea `build`: no se usa `NODE_ENV` ni `spa.config.js`.
- Los scripts clásicos de `src/` (`.cjs.js` y `tooltips.js`) no pueden importar el paquete ESM. Cada bloque `@engine:*` de `index.html` carga `app/framework/dev-logger/global.js` después del import map y antes del entry; ese archivo publica `globalThis.DevLogger` y los clásicos crean su logger con `globalThis.DevLogger.createLogger({...})`. El puente importa el especificador bare, así que el swap de `dist/` lo alcanza; en producción `globalThis.DevLogger.createLogger` devuelve el no-op.
- En producción el logger es un no-op congelado: `banner`, `section`, `debug`, `info` y `success` no imprimen; `warn` y `error` llegan a `console.warn`/`console.error` con prefijo plano `[scope]`. El import map no cambia entre desarrollo y build.
- `@antonydevtech/dev-logger`, `@antonydevtech/jquery-spa-core`, `@antonydevtech/vanilla-spa-core`, `@antonydevtech/spa-loading-effect`, `@antonydevtech/spa-server` y `@antonydevtech/spa-build` son los seis paquetes publicables del workspace: ninguno tiene `private`, todos limitan el tarball con `files`, declaran `publishConfig.access: public` y `repository.directory` apunta a su carpeta. Verificar con `pnpm --filter <paquete> pack` y `pnpm --filter <paquete> publish --dry-run --access public`; publicar de verdad exige `npm login` y 2FA. El resto de paquetes del workspace (`api/`) y la raíz siguen `private`.
- `index.html` guarda bloques `@engine:*` por motor con su import map y su entry (jQuery añade un bloque para los themes de jQuery UI). El crudo no se sirve: `dev-server` (con `packages/spa-server/src/engine-shell.js`) y `minifyRootIndex` dejan solo los bloques del motor elegido; cada motor apunta a `app/engines/jquery/main.js` o `app/engines/vanilla/main.js`.
- El import map de jQuery resuelve `@antonydevtech/jquery-spa-core` (y `/`); el de vanilla resuelve `@antonydevtech/vanilla-spa-core` (y `/`); ambos resuelven `@antonydevtech/spa-loading-effect` y `@antonydevtech/dev-logger`. URLs con `./` respecto del `<base>`.
- `src/engines/jquery/main.js` llama `effectLoadingPage()` y después `start({ isJQueryModule, initSpa: spa })`; la lógica de carga jQuery/plugin está en `packages/jquery-spa-core/src/start.js`.
- `src/engines/vanilla/main.js` llama `effectLoadingPage()` y después `start({ initSpa: spa })`; el motor vanilla está en `packages/vanilla-spa-core/src/start.js`.
- La configuración del sitio es `src/engines/<engine>/spa.js`. No metas opciones de proyecto dentro del paquete. El de jQuery importa `loadJQueryUILib` por el import map (`@antonydevtech/jquery-spa-core/libs/...`); el de vanilla pasa `routeManifest`, `routeModulesBase` y `base` a `spaLoaderContentHtml()`.
- `defaultSettings` define los valores por defecto. `$.extend({}, defaultSettings, options)` produce `settings`.
- Tras inyectar `components`, `actionsNavbar()` (dentro del plugin SPA) abre y cierra el menú principal y el de themes. El HTML y el SCSS están en `src/components/layout/layout-navbar.html` y `src/scss/components/layout/_layout-navbar.scss`. Themes CSS: `app/framework/jquery-spa-core/libs/jquery/ui/themes/`.
- `src/plugins/actions-navbars-with-jquery-jquery-ui/` es una pieza aparte. La SPA v6 no la importa. El comportamiento activo es `actionsNavbar()`.
- En jQuery la inyección de vistas usa `jQuery.load()` y `.html()`; es el contrato del plugin y no se sustituye. En vanilla el motor usa `fetch`, `DOMParser` y `DocumentFragment`, sin `innerHTML`.
- Una sola copia del vendor ESM: `app/framework/jquery-spa-core/libs/jquery-module/jquery/` (no duplicar en `app/libs/jquery-module/`).

## API y services opcionales

`api/` y `src/services/` son código del proyecto, no del framework. Un proyecto frontend-only no los necesita: no incluye `api/`, `src/services/`, PHP, MySQL ni variables `MYSQL_*`.

- **API:** si existe `api/src/app.js` y exporta `createApp()`, `packages/spa-server/src/dev-server.js` monta esa app en `{SITE_BASE}/api` (con `SITE_BASE` vacío, `/api`). Sin el archivo, el dev-server arranca y no monta `/api`.
- Si `api/src/app.js` existe pero no exporta `createApp()`, el arranque falla con un mensaje que nombra el archivo y el contrato. No se ignora en silencio.
- `api/src/app.js` es el mismo entrypoint que usa producción (`api/src/server.js`, puerto `3300`). No dupliques la composición de routers: agrega los routers ahí.
- **Services:** `src/services/` se copia a `app/services/` solo si la carpeta existe. El handler PHP del dev-server solo actúa sobre archivos `.php` existentes. Sin `src/services/` no hace falta `php-cgi` ni MySQL para levantar `pnpm dev`.
- Un starter con backend (`starter-jquery-full` o equivalente) incluye `api/`, `src/services/`, PHP/MySQL y declara `express` y `mysql2` en las dependencias de `api/`.
- Un starter frontend-only no incluye `demos/backend/*` ni sus enlaces en navbar, footer y home.

## Consulta MySQL

La página `demos/backend/php-con-mysql` hace `POST` a `app/services/mysql/query.php`. Ese PHP está en `src/services/mysql/query.php` y Gulp lo copia a `app/services/` y luego a `dist/`. El navegador lo pide igual en `pnpm dev` y en Nginx.

La página `demos/backend/node-mysql` hace `POST` a `api/mysql/query`, relativo al `<base>`. El handler vive en `api/src/mysql-query.js` y exporta `createApiRouter()`. `api/src/app.js` compone ese router con `api/src/tasks-router.js`; `packages/spa-server/src/dev-server.js` monta `api/src/app.js` si existe y el proceso de producción (`api/src/server.js`, puerto `3300`) usa la misma app. `pnpm preview` no lo monta.

- No cambies el `fetch` de la página PHP a `api/mysql/query`. Son dos entradas del mismo contrato.
- En el VPS, el subdominio `mis-frameworks-spa.antonydev.tech` incluye `infra/nginx/mis-frameworks-spa.antonydev.tech-api.conf` como `location ^~ /framework-spa-with-jquery-and-vanilla/api/` hacia `127.0.0.1:3300`. El `3200` queda para el `jquery-node` legado. Con el `SITE_BASE` de este demo, las páginas piden `api/...` relativo al `<base>`. Sin ese proceso, el `POST` cae en `index.html` y responde 405 con HTML.
- La validación de solo lectura vive en el PHP y en `api/src/mysql-query.js`. Si tocas uno, deja el mismo contrato JSON (`ok`, `message`, `columns`, `rows`) o las páginas divergen.
- `src/services/load-env.php` sube directorios hasta encontrar `.env`. En producción ese archivo está junto al `index.html`, no dentro de `app/`.
- Local: Docker, `MYSQL_PORT=3307`, base `framework_spa_with_jquery_and_vanilla` y usuario `framework_spa_user`, archivo `.env`. El contenedor es `framework-spa-with-jquery-and-vanilla-mysql`; el volumen viejo se conserva como respaldo y no se usa.
- VPS: el MySQL del sistema en el puerto **3306**, con la misma base y el mismo usuario propios. Las credenciales van en `.env.production`. La plantilla versionada es `.env.production.example`. `deploy.sh` lo sube como `.env` con modo `640` y grupo `www-data`, al web root de PHP y a `/opt/jquery-and-vanilla-node-api/.env`. El `jquery-node` legado del sitio v5 conserva `/opt/jquery-node-api/.env`. La base y el usuario legacy `jquery_mis_plugins_spa` / `jquery_user` no se tocan. La provisión del VPS vive en `infra/provision/provision-mysql-database.sh` y se ejecuta después de `deploy.sh`. Sin el grupo `www-data`, PHP-FPM no lee el `.env` y conecta al 3307 (`Connection refused`).
- No uses la base `jquery_escuelait_classicmodels` para esta página.

### Dependencias de `api/`

`api/` es opcional: un proyecto frontend-only no lo incluye ni instala `express`/`mysql2`. En este monorepo es miembro del workspace de `pnpm-workspace.yaml`. Las versiones compartidas con la raíz se declaran **solo** en el bloque `catalog` de ese archivo y los manifiestos las referencian con `"catalog:"`. Así dev y producción resuelven la misma versión y no hay dos listas que sincronizar a mano.

- `pnpm install` en la raíz cubre las dos zonas: hay un único `pnpm-lock.yaml` versionado.
- `allowBuilds` del workspace deja correr los scripts de `sharp` y `@parcel/watcher`. pnpm 10+ los bloquea por defecto y sin ellos falla el build.
- La versión de Node está fijada en `.nvmrc` (`24.22.3`, la misma del VPS) y declarada en `engines` de los dos `package.json`. Con nvm, `nvm use` la toma del archivo; `pnpm` lo resuelve corepack desde `packageManager`.
- El proceso de producción no instala nada: `deploy.sh` arma el artefacto con `pnpm --filter jquery-and-vanilla-node-api deploy .deploy-api --prod` y sube ese directorio, `node_modules` incluido.

## Demos PHP y Express

`demos/backend/php` hace `POST` a `app/services/php/validate.php` (`src/services/php/validate.php`). Gulp lo copia igual que el PHP de MySQL. No usa `.env` ni la base.

`demos/backend/node-express` hace `GET`, `POST` y `DELETE` a `api/tasks`, relativo al `<base>`. El router está en `api/src/tasks-router.js` y lo compone `api/src/app.js`. `packages/spa-server/src/dev-server.js` monta esa app en `{SITE_BASE}/api` (con `SITE_BASE` vacío, `/api`) si existe. En producción lo sirve `jquery-and-vanilla-node` detrás del fragmento nginx del subdominio. Preview no ejecuta ese proceso: la página tiene que mostrar el fallo en el DOM.

## Convenciones de código

Al crear o editar `.js` y `.html` de este repo (no vendors):

- Banner de archivo según `skill-format-comment-code`: tras `/*` o `<!--`, las tres líneas siguientes empiezan con 4 espacios y tienen la misma longitud.
- Funciones, objetos y tipos de primer nivel llevan el banner de `skill-javascript` (`-----  \`nombre()\`  -----`).
- Variables, constantes y funciones locales: `/** - \`descripción\` */`. Añade `@type` solo cuando el tipo no se infiere.
- Cada `if`, `else`, `else if`, `for`, `while`, `switch`, `case`, `default`, `try`, `catch`, `finally`, `return`, `throw` y cada llamada que no sea una declaración nueva lleva `//  -----  descripción  -----` justo antes, con la misma sangría.
- `let` y `const`. Funciones flecha. Sin `var`, `alert`, `confirm` ni `prompt`.
- HTML de páginas y componentes: etiquetas semánticas en los `.html` de `src/`. El feedback visual va al DOM, no a diálogos nativos.
- Una línea en blanco entre instrucciones y entre variables hermanas. Tres líneas en blanco entre función y función.
- Comentarios en español, en minúsculas salvo nombres propios, describiendo lo que hace esa línea.
- Tipos de dominio del sitio en `types/*.d.js`; tipos de paquete en `packages/<paquete>/types/`. Referencia con `/// <reference path="..." />` cuando el archivo los necesite.
- `jsconfig.json` ya incluye `src/`, `types/`, `packages/spa-server/`, `packages/spa-build/`, `spa.config.js`, `api/` y el `gulpfile.js` fino. No conviertas el proyecto a TypeScript ni añadas alias `@/`.
- El pipeline Gulp vive en `packages/spa-build/`; el `gulpfile.js` raíz solo registra tareas. Opciones de carpetas y vendors: `spa.config.js` (plantilla `spa.config.js.example`). En la raíz quedan `gulp` (CLI) y `dotenv` porque el `gulpfile.js` los importa directamente; el resto de dependencias de build están en el manifiesto de `@antonydevtech/spa-build`.

Este repositorio no es un proyecto Astro. No añadas Prettier, `prettier-plugin-astro` ni `tsconfig` paths salvo que se pida.

No reformatees un archivo entero si el cambio es local. Aplica las convenciones en el código que toques.

## Comandos

```bash
pnpm install
pnpm dev          # reset + watch + servidor en :9876 y abre el navegador
pnpm stop:dev
pnpm refresh      # regenera app/ sin quedar a la escucha
pnpm code-highlight
pnpm build
pnpm test         # tests del API, de spa-server, de las rutas de spa-build, del dev-logger, de jquery-spa-core, de vanilla-spa-core y de spa-loading-effect (node:test)
pnpm typecheck    # chequeo de tipos con el tsc de la raíz sobre jsconfig.json
pnpm preview      # sirve dist/ en :8765 y abre el navegador
```

El detalle de cada script está en `package.json` → `scriptsDoc` y en el README.

`pnpm typecheck` usa el `typescript` de la raíz con `jsconfig.json` (`checkJs` + `strict`). VS Code apunta al mismo compilador por `.vscode/settings.json` → `typescript.tsdk`; si el editor marca diagnósticos que la terminal no da, revisar que la carpeta esté abierta como workspace propio (no un workspace sin guardar) y que `TypeScript: Select TypeScript Version` diga *Workspace Version*, porque el TS server puede resolver otro programa de tipos. Estado medido (2026-12-13): **1296 errores** — **0** en `packages/jquery-spa-core`, ~108 en código propio (`spa-server` 43, `api/` 34, `types/` 24, `src/plugins/actions-navbars-*` 6, `spa-build` 1) y ~1262 en dependencias de `node_modules` —, por lo que **todavía no es un gate**: no está en `pnpm test` ni en CI. El árbol vendoreado `packages/jquery-spa-core/src/libs/jquery-module/jquery-ui` queda **excluido** en `jsconfig.json`: son fuentes UMD de terceros (aportaban 1035 de esos errores) que el repo no puede tipar sin reescribir la librería, y la regla de vendors prohíbe reformatearlas o comentarlas. `src/scripts` **sí** se chequea: entró con `DOM.Iterable` en `lib` y la declaración del global `DevLogger` en `types/global.d.ts`, y aporta 0 errores sobre sus 27 archivos.

## Qué no hacer

- No editar `app/`, `dist/` ni el HTML de `src/markdown-shiki/`.
- No añadir dependencias npm si no se piden.
- No declarar `express`, `dotenv` ni `mysql2` fuera del `catalog` de `pnpm-workspace.yaml`. Si una zona necesita otra versión, se añade una entrada al catalog y ambas la referencian.
- No commitear `.env`, `.env.production`, `deploy.sh`, `node_modules/` ni `prompts/`. El `pnpm-lock.yaml` sí se versiona.
- No cambiar `base` en un solo archivo.
- No duplicar lógica de navbar o de carga de rutas fuera del plugin que ya la posee.
- No acoples los paquetes de `packages/` a `api/` ni a `src/services/`: son opcionales. El único contrato es `api/src/app.js` con `createApp()`.
- No dar por hecho que el curso `escuelait` y este prototipo deben quedar idénticos: si se trae una mejora, se adapta a la estructura de v6.
