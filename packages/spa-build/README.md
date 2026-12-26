# @antonydevtech/spa-build

Pipeline de build de la SPA: registra las tareas Gulp del proyecto (copia `src/` a `app/`, compila SCSS, genera los bloques Shiki y minifica a `dist/`) y publica el runtime de los paquetes en el árbol servido.

- Versión del paquete: **0.1.0**.
- Requiere **Node >= 24** (ESM; la suite corre con `node --test`).
- Dependencias de runtime: `@antonydevtech/dev-logger`, `@antonydevtech/spa-server`, `del`, `dotenv`, `gulp`, `gulp-clean-css`, `gulp-htmlmin`, `gulp-plumber`, `gulp-sass`, `gulp-terser`, `sass`, `sharp` y `shiki`.

## Instalación

```bash
npm install --save-dev @antonydevtech/spa-build
```

## Módulos

| Export | Qué hace |
|---|---|
| `@antonydevtech/spa-build/register-gulp.js` | `registerGulp({ projectRoot, config })`: devuelve el mapa de tareas Gulp del proyecto según `spa.config.js` |
| `@antonydevtech/spa-build/generate-markdown-shiki.js` | `generateMarkdownShiki({ projectRoot, config })`: genera los bloques HTML resaltados en `dirs.markdownShiki` y devuelve `{ generated, skipped }` |

`./package.json` también está exportado. No hay export `"."` ni campo `bin`: el CLI de Shiki se invoca con `node`.

## Uso desde el `gulpfile.js`

```js
import 'dotenv/config';
import spaConfig from './spa.config.js';
import { registerGulp } from '@antonydevtech/spa-build/register-gulp.js';

const tasks = registerGulp({ projectRoot: process.cwd(), config: spaConfig });

export const { refresh, build, watchSrc, dev } = tasks;
export default tasks.build;
```

`registerGulp` devuelve siempre las **37 tareas comunes** (`cleanDist`, `cleanApp`, `cleanMarkdownShiki`, `resetDev`, `clean`, `convertImages`, `copyAssets`, `copyConfig`, `copyComponents`, `copyEngine`, `copyFonts`, `copyFrameworkSpaLoadingEffect`, `copyFrameworkDevLogger`, `copyMarkdownShiki`, `copyPages`, `copyPagesComponents`, `copyPdfs`, `copyPlugins`, `copyRoutes`, `copyServices`, `copyScripts`, `css`, `cssPages`, `styles`, `refresh`, `watchSrc`, `dev`, `watchStyles`, `minifyRootIndex`, `htaccessToDist`, `minifyHtml`, `minifyAllCss`, `minifyAllJs`, `minifyServices`, `copyStaticAssetsToDist`, `addTsNoCheck`, `build`) más las del motor elegido:

- **jquery** (40 claves): `copyFrameworkJquerySpaCore`, `copyVendorJQuery`, `copyVendorJQueryUI`.
- **vanilla** (38 claves): `copyFrameworkVanillaSpaCore`.

Resumen de qué hace cada grupo: `clean*` y `resetDev` vacían `dist/`, `app/` y `src/markdown-shiki/`; las `copy*` copian `src/` a `app/`, el `site-base` del paquete a `app/config/site-base.js`, la plantilla del motor elegido a `app/engines/<motor>/`, el runtime de los paquetes a `app/framework/<paquete>/` y los vendors de jQuery a `app/framework/jquery-spa-core/libs/jquery-module/`; `css`/`cssPages`/`styles` compilan SCSS; `convertImages` convierte los PNG de `config.convertImages.pngGlob` a AVIF; `generateShiki` (interno de `refresh`/`build`) escribe los bloques; `minify*`/`htaccessToDist` arman `dist/`; `publishDevLoggerNoop` (interno de `build`) reemplaza el logger de `dist/` por su no-op; `watchSrc`/`dev`/`watchStyles` observan cambios; `addTsNoCheck` ejecuta `addTsNoCheck.js` de la raíz solo con `NODE_ENV=development`.

## CLI de Shiki

```bash
node node_modules/@antonydevtech/spa-build/src/generate-markdown-shiki.js
```

Se corre desde la raíz del proyecto: carga `.env` con `dotenv/config`, importa el `spa.config.js` del proyecto y escribe los bloques en `dirs.markdownShiki`. Imprime una línea por entrada y el resumen final, con el prefijo `[spa-build/generate-markdown-shiki]`.

## `spa.config.js`

El paquete lee la configuración del `spa.config.js` del proyecto (default export):

| Campo | Uso |
|---|---|
| `engine` | `'jquery'` o `'vanilla'` cuando `SPA_ENGINE` no tiene valor |
| `dirs` | `{ src, app, dist, markdownShiki, routes }` |
| `shiki` | `{ theme, stripHeaderBanner, routeFilePattern, routeManifestFile }` |
| `siteBase` | `{ packageFile, appConfigFile, srcReexportDir }` |
| `root` | `{ indexHtml, htaccess }` |
| `convertImages` | `{ pngGlob }` |
| `vendor` | `{ jqueryModule, jqueryUiWidgets }` |
| `framework` | Raíces y destinos de los paquetes copiados a `app/framework/` (`jquerySpaCore`, `vanillaSpaCore`, `spaLoadingEffect`, `devLogger` y sus `*App`); opcional |
| `extraCopy` | Reservado en el tipo (`[]`); las tareas actuales no lo consumen |

Los defaults de `build-paths.js` apuntan a la disposición del monorepo (`packages/...`, `siteBase.packageFile: 'packages/spa-server/src/site-base.js'`). En un proyecto instalado desde npm hay que declarar en `spa.config.js` las rutas reales (por ejemplo `node_modules/@antonydevtech/spa-server/src/site-base.js` y `node_modules/@antonydevtech/<paquete>/src` para `framework.*`).

## Variables de entorno

| Variable | Uso | Por defecto |
|---|---|---|
| `SITE_BASE` | Prefijo público del sitio; la lee `@antonydevtech/spa-server/site-base.js` al importarse, así que el proyecto debe cargar `dotenv/config` antes | obligatoria (vacía para la raíz) |
| `SPA_ENGINE` | Motor (`jquery` o `vanilla`); gana sobre `spa.config.js` → `engine` | el de `spa.config.js` |
| `CHOKIDAR_USEPOLLING` | `true` activa polling en el watch | sin polling |
| `CHOKIDAR_INTERVAL` | Intervalo de polling en ms | `250` |
| `NODE_ENV` | `development` habilita `addTsNoCheck` | — |

## Qué espera del proyecto que lo consume

- `spa.config.js` en la raíz con la forma de arriba.
- `index.html` en la raíz con los bloques `@engine:jquery:start/end` y `@engine:vanilla:start/end`, el marcador `%SITE_BASE%` y las referencias al CSS generado (`app/css/globals.css`).
- `.htaccess` en la raíz con `%SITE_BASE%`.
- `src/` con la disposición del framework: `engines/<motor>/`, `routes/` (módulos `route-*.js` y `route-manifest.js`), `pages/`, `pages-components/`, `components/`, `scss/globals.scss` (y `scss/pages/*.scss`), `scripts/**/*.js`, `assets/`, `fonts/`, `libs/`, `pdfs/`, `plugins/`, `services/` y `config/`.
- Para el motor jQuery: `node_modules/jquery` y `node_modules/jquery-ui` con los módulos listados en `vendor.jqueryUiWidgets`.

## Qué produce

- `app/`: copia y compilado de `src/` (`app/engines/<motor>/`, `app/framework/<paquete>/` del motor elegido, `spa-loading-effect` y `dev-logger`), `app/config/site-base.js`, CSS con sourcemaps (`app/css/globals.css`, `app/css/pages/`), `app/js/`, `app/routes/`, `app/components/`, `app/pages/`, `app/assets/` y `app/markdown-shiki/`.
- `dist/`: `dist/index.html` (minificado, solo el bloque del motor elegido y `%SITE_BASE%` sustituido), `dist/.htaccess`, `dist/app/**` con CSS, JS, HTML y PHP minificados, los estáticos copiados y en `dist/app/framework/dev-logger/` el `index.js` del no-op de producción (sin `index.prod.js`, `levels.js` ni `renderers.js`).

## Logging

Cada módulo con salida usa `createLogger` de `@antonydevtech/dev-logger` con scope `spa-build/create-gulp-tasks` o `spa-build/generate-markdown-shiki` y versión `0.1.0`.

## Tipos

`types/` (config, paths, tareas, vinyl mínimo, Shiki y el swap del logger) viaja en el tarball para el `checkJs` de este repositorio. El `package.json` no lleva campo `"types"`: la primera versión entrega el JS.

## Licencia

ISC. Ver `LICENSE`.
