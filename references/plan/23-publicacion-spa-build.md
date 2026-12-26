# Plan — SPEC 23: caracterización y publicación de `@antonydevtech/spa-build@0.1.0`

Espejo de `references/plan/22-publicacion-spa-server.md`. La fuente de verdad es `specs/23-publicacion-spa-build.md`.

## Archivos afectados

Dentro de `packages/spa-build/`:

```text
  package.json                          (version 0.1.0, sin private, files, publishConfig, repository,
                                         author, keywords, description, scripts.test con glob, dep dev-logger)
  LICENSE                               (nuevo, ISC 2026)
  README.md                             (nuevo)
  CHANGELOG.md                          (nuevo, fuera de files)
  src/create-gulp-tasks.js              (console.* → logger de dev-logger)
  src/generate-markdown-shiki.js        (console.* → logger de dev-logger)
  src/build-paths.js                    (sin cambios)
  src/dev-logger-prod.js                (sin cambios)
  src/register-gulp.js                  (sin cambios)
  test/build-paths.test.js              (2 actuales + A2)
  test/dev-logger-prod.test.js          (3 actuales, se conservan)
  test/register-gulp.test.js            (A1)
  test/generate-markdown-shiki.test.js  (A3, A4)
  test/gulp-tasks.test.js               (A5, A6, A7)
  test/logger.test.js                   (A9)
  test/helpers/                         (solo si hace falta: runner de tareas gulp en proceso hijo)
  types/                                (sin cambios; viajan en el tarball)
```

Fuera de la carpeta: `references/arquitectura/01-publicacion-npm-y-starter.md`, `AGENTS.md`, `README.md` y `specs/03-spa-build.md` (se actualizan al estado real en T6), `specs/23-publicacion-spa-build.md` y `odd/tasks/23-publicacion-spa-build.md`.

## Pasos

**T1 — rama y documentos.** Rama `feat/spa-build-publicacion-npm` desde `main`, SPEC 23, este plan y `odd/tasks/23-publicacion-spa-build.md` con mirror en Engram y todo visible.

**T2 — suite de caracterización.** `test/register-gulp.test.js` (A1, mapa de tareas por motor, 38/40 claves, override de `SPA_ENGINE`); `test/build-paths.test.js` (se conservan los 2 de `devLogger` y se agrega A2: engine, framework, vendor, siteBase, globs de src/app); `test/generate-markdown-shiki.test.js` (A3 módulo en proyecto temporal y A4 CLI en subproceso); `test/gulp-tasks.test.js` (A5 copias, A6 `minifyRootIndex`/`htaccessToDist`, A7 `build` vanilla y jquery de punta a punta con el swap del logger); `test/logger.test.js` (A9, rojo). Proyectos temporales con `mkdtempSync`, subprocesos con `cwd` temporal y `SITE_BASE`/`SPA_ENGINE` en el entorno, limpieza en `after`; `scripts.test` pasa a `node --test 'test/*.test.js'` si hay `test/helpers/`. Los 5 tests actuales (A8) se conservan.

**T3 — logging a dev-logger.** `@antonydevtech/dev-logger: workspace:*` en `dependencies`; `createLogger({ scope: 'spa-build/create-gulp-tasks', version: '0.1.0' })` en `create-gulp-tasks.js` (10 llamadas) y `createLogger({ scope: 'spa-build/generate-markdown-shiki', version: '0.1.0' })` en `generate-markdown-shiki.js` (2 llamadas); `src/` queda sin `console.*` y A9 pasa a verde.

**T4 — metadata, LICENSE, README y CHANGELOG.** `version` `0.1.0`, sin `private`, `author`, `keywords`, `description` nueva, `repository.directory`, `files: ["src", "types", "README.md", "LICENSE"]`, `publishConfig.access`, `scripts.test` con glob; `LICENSE` ISC 2026 copiada de `vanilla-spa-core`; `README.md` con exports, uso desde el gulpfile, CLI, consumidor, entorno y dependencias; `CHANGELOG.md` con la entrada `0.1.0`.

**T5 — pack y auditoría.** `pnpm --filter @antonydevtech/spa-build pack --pack-destination /tmp`, `tar -tzf` contra los 15 archivos esperados, verificación del `package.json` del tarball con `catalog:` y `workspace:*` reescritos, `publish --dry-run --access public` e instalación del `.tgz` en un `mktemp -d` fuera del repo: `registerGulp`/`generateMarkdownShiki` resuelven desde `node_modules` y un proyecto temporal con `spa.config.js` corre `refresh`/`build` desde el paquete instalado. Borrar el `.tgz`. En el repo: `SPA_ENGINE=jquery pnpm build` y `SPA_ENGINE=vanilla pnpm build` sin cambios en el demo.

**T6 — docs, verificación y cierre.** Actualizar `references/arquitectura/01-publicacion-npm-y-starter.md` (estado de `spa-build` y pendientes reales), `AGENTS.md`, `README.md` y `specs/03-spa-build.md` (línea de publicación); correr `pnpm test` y `pnpm typecheck` (baseline 1296, 0 en `packages/spa-build/test` salvo los previos); marcar la spec en `Implementada` con `Resultado` y cerrar el ODD con la evidencia.

**T7 — correcciones de la review nativa.** Si la review sobre el rango commiteado escala o pide corrección, se corrige lo corroborado y se documenta; el publish espera a que la review quede aprobada.

**T8 — publicación real, tag y release.** El dueño publica `@antonydevtech/spa-build@0.1.0` en npm (`latest`), pushea el tag anotado `spa-build@0.1.0` y crea el GitHub Release; se actualiza `specs/03-spa-build.md` y la arquitectura como publicada. Después, el spike puede reemplazar `scripts/copy-framework.js` por el pipeline real.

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

## Riesgos

- **Item 5**: versión nueva en npm con diez dependencias de terceros y dos del workspace. Se cubre con dry-run, auditoría del tarball e instalación fuera del repo corriendo el pipeline real; el publish queda para el dueño.
- La suite ejecuta Gulp/Sass/Shiki/`sharp` en proyectos temporales: limpieza en `after`, un temporal por caso, `convertImages` sin PNG y `watch` fuera de la suite.
- El contrato de `registerGulp` (38/40 claves según motor) lo consume el `gulpfile.js` raíz; A1 lo fija.
- La migración de logging cambia el prefijo de la salida de consola; A9 fija prefijo, versión y textos.

## Evidencia de cierre

Pendiente (T2–T6).
