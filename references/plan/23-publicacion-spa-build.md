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

**T3 — logging a dev-logger.** `@antonydevtech/dev-logger: workspace:*` en `dependencies`; `createLogger({ scope: 'spa-build/create-gulp-tasks', version: '0.1.0' })` en `create-gulp-tasks.js` (8 llamadas) y `createLogger({ scope: 'spa-build/generate-markdown-shiki', version: '0.1.0' })` en `generate-markdown-shiki.js` (2 llamadas); `src/` queda sin `console.*` y A9 pasa a verde.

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

- **Item 5**: versión nueva en npm con once dependencias de terceros y dos del workspace. Se cubre con dry-run, auditoría del tarball e instalación fuera del repo corriendo el pipeline real; el publish queda para el dueño.
- La suite ejecuta Gulp/Sass/Shiki/`sharp` en proyectos temporales: limpieza en `after`, un temporal por caso, `convertImages` sin PNG y `watch` fuera de la suite.
- El contrato de `registerGulp` (38/40 claves según motor) lo consume el `gulpfile.js` raíz; A1 lo fija.
- La migración de logging cambia el prefijo de la salida de consola; A9 fija prefijo, versión y textos.

## Evidencia de cierre

- `pnpm --filter @antonydevtech/spa-build test`: **31/31** (A1–A9; A1–A8 verdes sobre el código original, A9 rojo hasta T3). Suite creada en T2 por `gentle-ai-worker`; `test/helpers/spa-build-project.js` con proyectos temporales y subprocesos con deadline.
- `pnpm test` (raíz): **164/164** en siete filtros (11 API + 58 spa-server + 31 spa-build + 20 dev-logger + 12 jquery-spa-core + 25 vanilla-spa-core + 7 spa-loading-effect).
- `pnpm typecheck`: **1296** (baseline), 0 en `packages/spa-build/test`; el único de `packages/spa-build` es el previo de `create-gulp-tasks.js`.
- Logging: `@antonydevtech/dev-logger: workspace:*` (lockfile actualizado); los diez `console.*` (8 en `create-gulp-tasks.js`, 2 en `generate-markdown-shiki.js`) migrados a `createLogger` con scopes `spa-build/create-gulp-tasks` y `spa-build/generate-markdown-shiki` y `version: '0.1.0'`; `grep console.` en `src/`: sin coincidencias.
- Metadata: `0.1.0`, sin `private`, `files: ["src", "types", "README.md", "LICENSE"]`, `publishConfig.access: public`, `repository.directory: packages/spa-build`, `exports` sin cambios; `LICENSE` ISC byte-idéntica a `vanilla-spa-core`; `README.md` y `CHANGELOG.md` (fuera de `files`).
- Tarball (`pack --pack-destination /tmp`): **15 archivos** (`package.json`, `README.md`, `LICENSE`, 5 `src/*.js`, 7 `types/*`); `dev-logger` `0.1.1`, `spa-server` `0.1.0` y los once del catálogo con rango; sin `catalog:` ni `workspace:*`.
- `publish --dry-run --access public --no-git-checks`: exit 0 (`Skip publishing @antonydevtech/spa-build@0.1.0 (dry run)`).
- Instalación del `.tgz` en un `mktemp -d` fuera del repo: `npm install` trae `spa-build@0.1.0`, `spa-server@0.1.0` y `dev-logger@0.1.1`; `import` de `registerGulp`/`generateMarkdownShiki` desde `node_modules`; proyecto temporal con `spa.config.js` (rutas a `node_modules/@antonydevtech/...`) que corre `build` con el paquete instalado: 38 tareas vanilla, `dist/index.html` filtrado y con `/demo/`, `site-base` y no-op del logger reales, SCSS con `site-base()` resuelto, HTML de Shiki en `dist/app/markdown-shiki/pages/home/home.html` y CLI con prefijo `[spa-build/generate-markdown-shiki]`.
- `SPA_ENGINE=jquery pnpm build` y `SPA_ENGINE=vanilla pnpm build`: exit 0; `dist/app/framework/` con el motor elegido + `spa-loading-effect` + `dev-logger`; `git status` limpio.
- Docs: `references/arquitectura/01-publicacion-npm-y-starter.md`, `AGENTS.md` (seis paquetes publicables), `README.md` (specs 01..23) y `specs/03-spa-build.md` (línea `Publicación`) actualizados; `specs/23-publicacion-spa-build.md` en `Implementada` con `Resultado`.
- `git diff --check`: limpio.
- Review nativa (T7): lineage `review-c227ce504ce8184d` sobre `0c4a400..eb1ffcb` (20 archivos, 2785 líneas, tier `high`, lentes `review-risk`/`review-readability`/`review-reliability`, `opencode-go/kimi-k3.1-pro`) **aprobada** con acknowledgement quemado y sin correcciones; cuatro advisory no bloqueantes (`R2-redundant-stream-warning-assertion`, `R2-stale-delta-date`, `R2-unreachable-timeout-diagnostic`, `R3-gulp-warning-observability`) resueltos el 2026-12-26 en la rama `chore/spa-build-review-advisories` (ODD L12; suite de `spa-build` 33 tests, raíz 166/166, typecheck 1296 baseline).
- `Risk: item 5` (publicación npm con once dependencias de terceros y dos del workspace). Cerrado: `@antonydevtech/spa-build@0.1.0` publicado en npm (`latest`) el 2026-12-26 (tarball del registry con 15 archivos y dependencias reescritas), tag anotado `spa-build@0.1.0` sobre `f3b64cb` pusheado y GitHub Release `spa-build 0.1.0` publicado (`Latest`); PR #40 mergeada en `f3b64cb`.
