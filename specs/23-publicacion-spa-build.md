# SPEC 23 — Caracterización y publicación de `@antonydevtech/spa-build@0.1.0`

> **Estado:** Implementada
> **Depende de:** SPEC 03 (`specs/03-spa-build.md`), SPEC 16 (`specs/16-dev-logger-no-op-produccion.md`); patrón espejo de la SPEC 22 (`specs/22-publicacion-spa-server.md`)
> **Referencia:** `references/plan/23-publicacion-spa-build.md`
> **Fecha:** 2026-12-26
> **Objetivo:** Congelar con tests el comportamiento observable de `@antonydevtech/spa-build`, cerrar sus huecos de publicación (logging con `dev-logger`, versión, metadata, licencia y docs) y publicar `@antonydevtech/spa-build@0.1.0`.

## Por qué existe

`spa-build` es el último paquete del monorepo que falta publicar, después de `dev-logger`, `jquery-spa-core`, `vanilla-spa-core`, `spa-loading-effect` y `spa-server`. Es el pipeline de build del proyecto: lo consumen el `gulpfile.js` de la raíz y `spa.config.js`, y `spa-build` depende de `spa-server` (por eso va último en el orden topológico de `references/arquitectura/01-publicacion-npm-y-starter.md`).

Hoy está en `0.0.0`, `"private": true`, sin `README`, `LICENSE` ni `CHANGELOG`, sin `files`, `publishConfig` ni `repository.directory`, y solo dos archivos de test (5 casos: 2 de `build-paths.js` para `devLogger` y 3 de `dev-logger-prod.js`). Los cinco módulos de `src/` (5 archivos, ~74 kB, `create-gulp-tasks.js` con 1565 líneas y 40 tareas) no tienen suite de caracterización.

Tiene además un hueco de publicación propio: `create-gulp-tasks.js` (8 llamadas) y `generate-markdown-shiki.js` (2 llamadas) siguen con `console.*`, que la SPEC 15 dejó pendiente y la SPEC 21 ya cerró para `spa-loading-effect` migrando a `@antonydevtech/dev-logger`.

Publicar sin caracterizar repite el error que la SPEC 18 vino a evitar: `registerGulp()` es el contrato que el `gulpfile.js` raíz desestructura (40 nombres) y `generateMarkdownShiki` es la entrada de `pnpm code-highlight`, que el demo usa en cada `pnpm refresh` y `pnpm build`.

## Alcance

**Entra:**

- Suite de caracterización de `packages/spa-build/` con `node --test`, sin dependencia nueva.
- Migración de los `console.*` de `src/` a `@antonydevtech/dev-logger` con `version: '0.1.0'`.
- Metadata de publicación: `0.1.0`, sin `private`, `files`, `publishConfig`, `repository.directory`, `author`, `keywords`, `description` nueva, `scripts.test` con glob.
- `LICENSE` (ISC 2026), `README.md` y `CHANGELOG.md` del paquete.
- Actualización de `references/arquitectura/01-publicacion-npm-y-starter.md` y de las listas de paquetes publicables.

**No entra:** migrar los consumidores del repo a la ruta instalada (el `gulpfile.js` raíz, `spa.config.js`, el script `code-highlight`, el type import a `./packages/spa-build/types/...` y los defaults `packages/...` de `build-paths.js` siguen igual), el spike (`skipe-framework-spa-jquery-vanilla`), el starter, `api/`, `src/`, el HTML/SCSS del demo, los vendors, `bin` o `exports` nuevos, `"types"` en `package.json`, ni `convertImages` con PNG reales o `watch` en la suite. El pipeline de estilos/scripts configurable (CSS plano, Sass, Tailwind, TypeScript y mixto JS+TS) tampoco entra: queda para la SPEC 24 (`0.2.0`, aditiva y retrocompatible, D8).

## Contrato

### Versión y generación

Paquete **`0.1.0`**. No tiene generación `vN`: es el pipeline de build del proyecto, sin variantes por motor (el motor es configuración: `SPA_ENGINE` o `spa.config.js` → `engine`).

### Estructura del paquete

```text
packages/spa-build/
  package.json
  LICENSE
  README.md
  CHANGELOG.md
  src/
    build-paths.js
    create-gulp-tasks.js
    dev-logger-prod.js
    generate-markdown-shiki.js
    register-gulp.js
  test/
    build-paths.test.js          (2 actuales + A2)
    dev-logger-prod.test.js      (3 actuales, se conservan)
    register-gulp.test.js        (A1)
    generate-markdown-shiki.test.js (A3, A4)
    gulp-tasks.test.js           (A5, A6, A7)
    logger.test.js               (A9)
    helpers/                     (solo si hace falta: runner de tareas en proceso hijo)
  types/
    dev-logger-prod.d.js
    gulp-task.d.js
    gulp-vinyl.d.ts
    markdown-shiki-gen.d.js
    spa-build-config.d.js
    spa-build-package.d.ts
    spa-build-paths.d.js
```

### Infraestructura de test

- `scripts.test` del paquete pasa de `node --test` a `node --test 'test/*.test.js'` (igual que `spa-server`, `vanilla-spa-core` y `spa-loading-effect`): si hay `test/helpers/`, el runner pelado los ejecutaría como tests.
- **Sin dependencia nueva**: solo `node:test`, `node:assert`, `node:fs`, `node:os`, `node:path`, `node:child_process` y las dependencias que el paquete ya declara (`shiki`, `gulp`, `gulp-sass`, `sass`, `gulp-terser`, `gulp-clean-css`, `gulp-htmlmin`, `del`, etc.). Los tests importan módulos propios por ruta relativa (`../src/...`), sin `jsdom` ni navegador.
- Cada caso construye un **proyecto temporal mínimo** con `mkdtempSync(join(tmpdir(), ...))` y lo borra en `after`: `spa.config.js` local con rutas relativas al temporal (sin `node_modules` real: las raíces de `siteBase.packageFile`, `framework.*`, `vendor.jqueryModule` y `vendor.jqueryUiWidgets` se apuntan a archivos del propio temporal cuando el caso las copia), `index.html`, `.htaccess`, `src/` mínimo. Nada se corre contra `src/`, `app/` ni `dist/` del repo.
- Las **tareas Gulp** y el **CLI** se ejecutan en un subproceso con `cwd` en el proyecto temporal (`node` con `process.chdir` antes de registrar las tareas, o `spawnSync(process.execPath, ...)` con `cwd: tmp`), con `SITE_BASE` y `SPA_ENGINE` fijados en el entorno del subproceso y deadline; nunca en el proceso de test.
- La suite no levanta `watch`, no corre `convertImages` con PNG reales y no usa BrowserSync.

### Qué se afirma (A1–A9)

- **A1** — `src/register-gulp.js`: `registerGulp({ projectRoot, config })` devuelve el mapa de `createGulpTasks` con cada valor función. Con `engine: 'vanilla'` (sin `SPA_ENGINE`) trae las **37 tareas comunes** (`cleanDist`, `cleanApp`, `cleanMarkdownShiki`, `resetDev`, `clean`, `convertImages`, `copyAssets`, `copyConfig`, `copyComponents`, `copyEngine`, `copyFonts`, `copyFrameworkSpaLoadingEffect`, `copyFrameworkDevLogger`, `copyMarkdownShiki`, `copyPages`, `copyPagesComponents`, `copyPdfs`, `copyPlugins`, `copyRoutes`, `copyServices`, `copyScripts`, `css`, `cssPages`, `styles`, `refresh`, `watchSrc`, `dev`, `watchStyles`, `minifyRootIndex`, `htaccessToDist`, `minifyHtml`, `minifyAllCss`, `minifyAllJs`, `minifyServices`, `copyStaticAssetsToDist`, `addTsNoCheck`, `build`) más `copyFrameworkVanillaSpaCore` (**38 claves**); con `engine: 'jquery'` trae las mismas 37 más `copyFrameworkJquerySpaCore`, `copyVendorJQuery` y `copyVendorJQueryUI` (**40 claves**) y no `copyFrameworkVanillaSpaCore`; `SPA_ENGINE` no vacío en el entorno pisa a `config.engine`. Se fija además que el `gulpfile.js` raíz desestructura 40 nombres (incluye `copyFrameworkVanillaSpaCore`, que en jquery queda `undefined`).
- **A2** — `src/build-paths.js`: `buildPaths(config)` — se conservan los 2 tests actuales de `devLogger` (defaults y overrides) y se agrega: `engine` sale de `resolveConfiguredEngine(config.engine)` (`root: '<src>/engines/<e>'`, `appDir: '<app>/engines/<e>'`, `publish: '<src>/engines/<e>/**/*'`); defaults de `framework` (`packages/jquery-spa-core/src` → `app/framework/jquery-spa-core`, `packages/vanilla-spa-core/src` → `app/framework/vanilla-spa-core`, `packages/spa-loading-effect/src` → `app/framework/spa-loading-effect`, `packages/dev-logger/src` → `app/framework/dev-logger`) con sus `publish` y overrides; `vendor` (`node_modules/jquery`, `jqueryDistModule` de `config.vendor.jqueryModule`, `node_modules/jquery-ui`, `node_modules/jquery-ui/ui`, `jqueryUIUi` = `config.vendor.jqueryUiWidgets`); `packages.spaServerSiteBaseFile` = `config.siteBase.packageFile` y su `Dir`; los globs de `src` (`assets`, `components`, `fonts`, `libs`, `markdownShiki`, `pages`, `pagesComponents`, `pdfs`, `plugins`, `routes`, `services`, `scripts`, `scriptsNoMap`, `scssGlobals`, `scssPages`, `scssAll`, `claseImagesPng`, `config`, `configDir`) y de `app` (`html`, `css`, `js`, `jsNoMap`, `php`) derivados de `dirs` y del config.
- **A3** — `src/generate-markdown-shiki.js`: `generateMarkdownShiki({ projectRoot, config })` en proyecto temporal escanea `dirs.routes` con `shiki.routeFilePattern` excluyendo `shiki.routeManifestFile`, importa cada módulo y toma la propiedad con `MarkdownShikiHtml`; genera el HTML de Shiki en `<dirs.markdownShiki>/<relOutput>/<fileName>` (tema `shiki.theme`) para cada entrada completa con fuente existente y devuelve `{ generated, skipped }`; omite sin lanzar las entradas con extensión no soportada, sin `fileName`, `urlInput` u `urlOutput`, con `urlOutput` sin `markdown-shiki/`, o con fuente inexistente; `urlInput`/`urlOutput` se resuelven contra `projectRoot` descontando la `base` de `SITE_BASE`; `stripHeaderBanner: true` quita banners y `@ts-nocheck`/`use strict` iniciales del código resaltado y `false` no; imprime una línea por entrada (`✅`/`⚠️`) y el resumen `🎉  Completado — generados: N | omitidos: M`.
- **A4** — CLI `src/generate-markdown-shiki.js` en subproceso con `cwd` en proyecto temporal y `SITE_BASE=/demo`: importa el `spa.config.js` del proyecto, genera los archivos con URLs `/demo/...` resueltas al temporal y sale con código 0. Se invoca `node <ruta>/src/generate-markdown-shiki.js` (sin `bin`).
- **A5** — Tareas de copia en proyecto temporal: `copyConfig` escribe `app/config/site-base.js` idéntico a `config.siteBase.packageFile`; `copyEngine` copia `src/engines/<elegido>/**` a `app/engines/<elegido>/` y no copia el otro motor, y con `SPA_ENGINE` del subproceso cambiado copia el otro; `copyRoutes` copia `src/routes/**` a `app/routes/`; `copyFrameworkDevLogger`, `copyFrameworkSpaLoadingEffect` y el framework del motor elegido (`copyFrameworkJquerySpaCore` + `copyVendorJQuery` + `copyVendorJQueryUI` en jquery; `copyFrameworkVanillaSpaCore` en vanilla) copian sus raíces configuradas a `app/framework/<paquete>/`.
- **A6** — `minifyRootIndex` y `htaccessToDist` en proyecto temporal con `index.html` que tiene bloques `@engine:jquery:start/end` y `@engine:vanilla:start/end`, `%SITE_BASE%` y comentarios HTML, y `.htaccess` con `%SITE_BASE%`: `dist/index.html` queda con el bloque del motor elegido, sin el otro ni marcadores, con la base sustituida y minificado; `dist/.htaccess` con la base sustituida; `SITE_BASE` vacía sustituye por `''`.
- **A7** — `build` de punta a punta en proyecto temporal mínimo (con `SPA_ENGINE=vanilla` y con `SPA_ENGINE=jquery`): `dist/index.html` filtrado y con la base, `dist/.htaccess`, `dist/app/config/site-base.js`, `dist/app/engines/<e>/...`, `dist/app/framework/<paquete>/...` del motor elegido (y `jquery-spa-core/libs/jquery-module/jquery/...` en jquery), HTML generado por Shiki en `dist/app/markdown-shiki/...`, CSS/JS minificados, y en `dist/app/framework/dev-logger/` el `index.js` del no-op (`index.prod.js` reemplazado) sin `index.prod.js`, `levels.js` ni `renderers.js`.
- **A8** — Se conservan los 5 tests actuales: 2 de `build-paths.test.js` (`buildPaths resuelve devLogger por defecto`, `buildPaths respeta los overrides de devLogger`) y 3 de `dev-logger-prod.test.js` (`swapDevLoggerEntry reemplaza el entrypoint y borra el logger de desarrollo`, `falla si falta index.prod.js`, `no hace nada si la carpeta no existe`).
- **A9** — `src/` sin `console.*`; `create-gulp-tasks.js` y `generate-markdown-shiki.js` crean su logger con `createLogger({ scope: 'spa-build/create-gulp-tasks', version: '0.1.0' })` y `createLogger({ scope: 'spa-build/generate-markdown-shiki', version: '0.1.0' })`; la salida del CLI en subproceso lleva el prefijo `[spa-build/generate-markdown-shiki]` y conserva los textos de los mensajes (`✅`, `⚠️`, `🎉  Completado — generados: …`); un aviso de tarea (`Archivo vacío: …`) sale con prefijo `[spa-build/create-gulp-tasks]`. **Rojo antes de T3.**

### Logging

`@antonydevtech/dev-logger` pasa a ser dependencia del paquete (`workspace:*`, reescrita a su versión en el tarball) y se migran los 10 `console.*` de `src/`:

| Archivo | Scope | Llamadas actuales | Después |
|---|---|---|---|
| `src/create-gulp-tasks.js` | `spa-build/create-gulp-tasks` | `console.error` ×3 (safePipe, `addTsNoCheck`), `console.warn` ×2 (archivo vacío, stream no soportado), `console.log` ×3 (sin PNG, `✅ avif`, stdout de `addTsNoCheck`) | `logger.error`, `logger.warn`, `logger.info` / `logger.success` |
| `src/generate-markdown-shiki.js` | `spa-build/generate-markdown-shiki` | `console.log` ×2 (mensaje por entrada, resumen) | `logger.info` |

Los textos de los mensajes no cambian; el prefijo de alcance y la versión `0.1.0` los pone `dev-logger`. Los otros tres módulos (`build-paths.js`, `dev-logger-prod.js`, `register-gulp.js`) no imprimen y no crean logger.

### Metadata y tarball

`package.json`: `version` `0.1.0`, sin `private`, `author`, `keywords`, `description` nueva (sin "piloto del workspace"), `license` ISC (ya presente), `type` module, `repository` con `directory: "packages/spa-build"`, `exports` sin cambios (`./package.json`, `./register-gulp.js`, `./generate-markdown-shiki.js`, sin `"."` ni `bin`), `files: ["src", "types", "README.md", "LICENSE"]`, `publishConfig.access: "public"`, `scripts.test: "node --test 'test/*.test.js'"`, `engines.node` se queda en `>=24.0.0`, sin `devDependencies`. `dependencies`: `@antonydevtech/dev-logger` y `@antonydevtech/spa-server` (`workspace:*`) más `del`, `dotenv`, `gulp`, `gulp-clean-css`, `gulp-htmlmin`, `gulp-plumber`, `gulp-sass`, `gulp-terser`, `sass`, `sharp` y `shiki` (`catalog:`); pnpm los reescribe a versión en el tarball.

Tarball esperado bajo `package/` (**15 archivos**): `package.json`, `README.md`, `LICENSE`, los cinco `src/*.js` y los siete `types/*`. Nada de `test/`, `node_modules`, `CHANGELOG.md` ni `.tgz`.

`LICENSE` ISC 2026 byte-idéntica a la de `vanilla-spa-core`, `spa-loading-effect` y `spa-server`.

`README.md` del paquete: qué exporta (`./register-gulp.js` → `registerGulp`; `./generate-markdown-shiki.js` → `generateMarkdownShiki`), cómo se usa desde el `gulpfile.js` del proyecto y como CLI (`node node_modules/@antonydevtech/spa-build/src/generate-markdown-shiki.js`, sin `bin`), qué espera del proyecto consumidor (`spa.config.js` con su forma, `index.html`, `.htaccess`, `src/` con `engines/`, `routes/`, `pages/`, `scss/`; `node_modules/jquery` y `node_modules/jquery-ui` para el motor jQuery), las variables de entorno que lee (`SITE_BASE`, `SPA_ENGINE`, `CHOKIDAR_*` del watch), los módulos que expone el paquete en `app/` y `dist/` y que `types/` es para el `checkJs` de este repo (sin campo `"types"`).

`CHANGELOG.md` con la entrada `0.1.0` del 2026-12-26, con el formato de `packages/spa-loading-effect/CHANGELOG.md`.

## Plan de implementación

`references/plan/23-publicacion-spa-build.md`: T1 rama y documentos; T2 suite de caracterización (A1–A8 verdes, A9 rojo); T3 logging a `dev-logger`; T4 metadata, LICENSE, README y CHANGELOG; T5 pack, auditoría e instalación fuera del repo; T6 docs, verificación y cierre; T7 correcciones de la review nativa; T8 publicación real, tag y release.

## Criterios de aceptación

- [x] `pnpm --filter @antonydevtech/spa-build test` en verde con A1–A9.
- [x] `pnpm test` de la raíz en verde con el filtro de `spa-build` ampliado.
- [x] `src/` sin `console.*` y los dos loggers con `version: '0.1.0'`.
- [x] `pnpm --filter @antonydevtech/spa-build pack --pack-destination /tmp` produce el tarball con exactamente los 15 archivos listados.
- [x] `publish --dry-run --access public` imprime `0.1.0`, acceso `public`, los mismos archivos y las dependencias reescritas (sin `catalog:` ni `workspace:*`).
- [x] Instalación del `.tgz` en una carpeta fuera del repo: `registerGulp` y `generateMarkdownShiki` resuelven desde `node_modules`, un proyecto temporal con `spa.config.js` corre `refresh`/`build` desde el paquete instalado y el CLI de Shiki genera los bloques.
- [x] `pnpm build` de los dos motores en el repo sigue produciendo lo mismo y el demo no cambia `gulpfile.js`, `spa.config.js`, el import map ni sus scripts.
- [x] `references/arquitectura/01-publicacion-npm-y-starter.md`, `AGENTS.md`, `README.md` y `specs/03-spa-build.md` actualizados; la spec en `Implementada`.
- [x] Publicación real en npm de `@antonydevtech/spa-build@0.1.0` (`latest`), tag anotado `spa-build@0.1.0` y GitHub Release publicado.

## Resultado

Implementada el 2026-12-26 (rama `feat/spa-build-publicacion-npm`): suite A1–A9 con **31 tests** (`node --test` sobre proyectos temporales y subprocesos, sin dependencia nueva; A1–A8 verdes sobre el código original, A9 rojo hasta T3), `pnpm test` de la raíz **164/164** en siete filtros (11 API + 58 spa-server + 31 spa-build + 20 dev-logger + 12 jquery-spa-core + 25 vanilla-spa-core + 7 spa-loading-effect), `pnpm typecheck` en el baseline de **1296** con 0 en `packages/spa-build/test` (el único de `packages/spa-build` es el previo de `create-gulp-tasks.js`). `@antonydevtech/dev-logger: workspace:*` en `dependencies`; los diez `console.*` de `create-gulp-tasks.js` (8) y `generate-markdown-shiki.js` (2) migrados a `createLogger` con scopes `spa-build/create-gulp-tasks` y `spa-build/generate-markdown-shiki` y versión `0.1.0`, con los textos preservados. `package.json` en `0.1.0`, sin `private`, con `files`, `publishConfig`, `repository.directory`, `author`, `keywords`, `description` nueva y `exports` sin cambios; `LICENSE` ISC byte-idéntica a `vanilla-spa-core`; `README.md` y `CHANGELOG.md` (fuera de `files`). Tarball de **15 archivos** con `dev-logger` `0.1.1`, `spa-server` `0.1.0` y los once paquetes del catálogo reescritos a rango; dry-run exit 0; instalación del `.tgz` fuera del repo con `npm install`, `import` de `registerGulp`/`generateMarkdownShiki` desde `node_modules` y un proyecto temporal que corre `build` con el paquete instalado (38 tareas vanilla, `site-base` y no-op del logger reales, Shiki y CLI con prefijo). `SPA_ENGINE=jquery pnpm build` y `SPA_ENGINE=vanilla pnpm build`: exit 0 y demo sin cambios. Docs actualizados: `references/arquitectura/01-publicacion-npm-y-starter.md`, `AGENTS.md`, `README.md`, `specs/03-spa-build.md`. Revisión nativa (T7): lineage `review-c227ce504ce8184d` sobre `0c4a400..eb1ffcb` (tier `high`, lentes `review-risk`, `review-readability` y `review-reliability`) **aprobada** con acknowledgement quemado y cuatro advisory no bloqueantes (`R2-redundant-stream-warning-assertion`, `R2-stale-delta-date`, `R2-unreachable-timeout-diagnostic`, `R3-gulp-warning-observability`) que se resolvieron el 2026-12-26 en la rama `chore/spa-build-review-advisories` (test `A9` con aserciones por aviso y salida observable de tarea en subproceso, orden de `timedOut` en `assertGulpOk` y sección `Deltas al 2026-12-26`; la suite de `spa-build` pasa a 33 tests y la raíz a 166/166). Publicación real (T8): `@antonydevtech/spa-build@0.1.0` en npm (`latest`, 2026-12-26T18:25:51Z; tarball del registry con los 15 archivos y las dependencias reescritas), tag anotado `spa-build@0.1.0` sobre `f3b64cb` (`f3b64cb840702167f4d50a43bcdb7614fbf61295`) pusheado y GitHub Release `spa-build 0.1.0` publicado (`Latest`, sin draft/prerelease); PR #40 mergeada en `f3b64cb`.

## Verificación

```bash
pnpm --filter @antonydevtech/spa-build test
pnpm test
pnpm --filter @antonydevtech/spa-build pack --pack-destination /tmp
tar -tzf /tmp/antonydevtech-spa-build-0.1.0.tgz
pnpm --filter @antonydevtech/spa-build publish --dry-run --access public
SPA_ENGINE=jquery pnpm build && SPA_ENGINE=vanilla pnpm build
```

Más la instalación del `.tgz` en un `mktemp -d` fuera del repo.

## Decisiones

- **D1** — Suite con `node --test` y sin dependencia nueva: proyectos temporales mínimos (`mkdtempSync`) y tareas/CLI en subprocesos con `cwd` temporal; no hace falta `jsdom` ni BrowserSync.
- **D2** — Los `console.*` de `src/` se migran a `@antonydevtech/dev-logger` con scope `spa-build/<archivo>` y `version: '0.1.0'` (mismo criterio que SPEC 21 para `spa-loading-effect`): los mensajes se conservan, cambia el prefijo de alcance. `@antonydevtech/dev-logger` entra como dependencia `workspace:*`.
- **D3** — Metadata: `files: ["src", "types", "README.md", "LICENSE"]`, `publishConfig.access: "public"`, `repository.directory: "packages/spa-build"`, `description` nueva sin "piloto del workspace", `scripts.test` con glob.
- **D4** — `exports` sin cambios (`./package.json`, `./register-gulp.js`, `./generate-markdown-shiki.js`), sin `"."` ni `bin`: el CLI de Shiki se invoca con `node <paquete>/src/generate-markdown-shiki.js` como hoy en el script `code-highlight` de la raíz.
- **D5** — `CHANGELOG.md` queda en la carpeta del paquete y fuera de `files`, como en los cinco publicados: lo pide `references/docs/01-como-hacer-una-release.md` antes de taggear.
- **D6** — Los consumidores del repo y los defaults de `build-paths.js` (`packages/...`) no se tocan: el demo sigue con `workspace:*`, el `gulpfile.js` raíz, `spa.config.js` y el type import local; migrarlos a la ruta instalada y armar el starter queda para la spec siguiente (lo lista `references/arquitectura/01-publicacion-npm-y-starter.md`). El spike tampoco se toca en esta spec.
- **D7** — `types/` viaja en el tarball para el `checkJs` de este repo, sin campo `"types"` en `package.json`, como en las otras publicaciones.
- **D8** — `0.1.0` publica el contrato actual (estilos con Sass, scripts JS ESM copiados y minificados): desacoplar las herramientas del pipeline (entradas de estilos `sass`/`css`/`tailwind`/`postcss`, transpilación por archivo para JS/TS mixto, sin bundler) se hace en una SPEC 24 como versión aditiva y retrocompatible `0.2.0`.

## Riesgos

- **Item 5** (delivery/environment): se publica una versión nueva en npm con once dependencias de terceros de build (`del`, `dotenv`, `gulp`, `gulp-clean-css`, `gulp-htmlmin`, `gulp-plumber`, `gulp-sass`, `gulp-terser`, `sass`, `sharp`, `shiki`) y dos del workspace (`spa-server`, `dev-logger`). Mitigación: dry-run, auditoría del tarball con las dependencias reescritas e instalación del `.tgz` fuera del repo corriendo el pipeline real; el publish lo ejecuta el dueño.
- La suite ejecuta Gulp, Sass, Shiki y `sharp` en proyectos temporales: puede ser lenta y sensible a rutas. Mitigación: un solo proyecto temporal por caso con limpieza en `after`, límites acotados, `convertImages` sin PNG y `watch` fuera de la suite.
- El contrato de `registerGulp` (38/40 claves según motor) lo consume el `gulpfile.js` raíz: A1 fija el conjunto actual, incluido `copyFrameworkVanillaSpaCore` desestructurado en jquery.
- La migración de logging cambia el formato de la salida de consola de las tareas y del CLI: A9 fija el prefijo y los textos.

## Qué **no** entra en esta spec

- Migrar los consumidores del repo ni los defaults de `build-paths.js` a `node_modules` (`import.meta.resolve`, `bin`/exports) ni el starter de `references/arquitectura/01-publicacion-npm-y-starter.md`.
- El spike `skipe-framework-spa-jquery-vanilla` (instalar ahí `spa-build` cuando esté publicado).
- Soportar Windows o macOS en el pipeline/watch.
- Cubrir `watch`, `convertImages` con PNG reales, `addTsNoCheck` (requiere `addTsNoCheck.js` en la raíz) ni BrowserSync en la suite.
- El publish real, tag y release: los corre el dueño con su passkey.
- Tipos de consumidor (`"types"` en `package.json`) y `bin` en el manifiesto.
