# ODD — SPEC 23 Caracterización y publicación de `@antonydevtech/spa-build@0.1.0`

Objetivo, alcance y criterios: `specs/23-publicacion-spa-build.md` (fuente de verdad, no se copia aquí).
Plan: `references/plan/23-publicacion-spa-build.md`.
Rama: `feat/spa-build-publicacion-npm` desde `main` (`0c4a400`).

## Specs

- S1 — Suite de caracterización de `packages/spa-build/` con `node --test` y sin dependencia nueva: A1 `registerGulp` (mapa de 38 claves en vanilla / 40 en jquery, `SPA_ENGINE` pisa `config.engine`); A2 `buildPaths` (2 actuales de `devLogger` más engine, framework, vendor, siteBase y globs); A3 `generateMarkdownShiki` en proyecto temporal (escaneo de `route-*.js`, omisiones, banner, salida y resumen); A4 CLI de Shiki en subproceso con `SITE_BASE=/demo`; A5 tareas de copia (`copyConfig`, `copyEngine`, `copyRoutes`, frameworks y vendor); A6 `minifyRootIndex` y `htaccessToDist` (bloque del motor elegido, `%SITE_BASE%`, base vacía); A7 `build` de punta a punta en vanilla y jquery con el no-op de `dev-logger`; A8 los 5 tests actuales se conservan. Proyectos temporales con `mkdtempSync` y subprocesos con `cwd` temporal; `scripts.test: "node --test 'test/*.test.js'"` si hay `test/helpers/`.
- S2 — Logging migrado a `@antonydevtech/dev-logger`: `createLogger({ scope: 'spa-build/create-gulp-tasks', version: '0.1.0' })` y `createLogger({ scope: 'spa-build/generate-markdown-shiki', version: '0.1.0' })`; 10 `console.*` reemplazados sin cambiar los textos; `src/` sin `console.*`; A9 verde (rojo antes de T3). `@antonydevtech/dev-logger: workspace:*` en `dependencies`.
- S3 — `package.json` publicable: `version` `0.1.0`, sin `private`, `author`, `keywords`, `description` nueva sin "piloto del workspace", `repository.directory: "packages/spa-build"`, `license` ISC, `exports` sin cambios, `files: ["src", "types", "README.md", "LICENSE"]`, `publishConfig.access: "public"`, `scripts.test: "node --test 'test/*.test.js'"`, `engines.node >=24`, sin `devDependencies`.
- S4 — `LICENSE` ISC 2026 byte-idéntica a `vanilla-spa-core`/`spa-server`; `README.md` (exports, uso desde el gulpfile, CLI sin `bin`, proyecto consumidor, `SITE_BASE`/`SPA_ENGINE`/`CHOKIDAR_*`, salidas en `app/` y `dist/`, `types/` para `checkJs`); `CHANGELOG.md` con la entrada `0.1.0` del 2026-12-26 y fuera de `files`.
- S5 — Tarball verificado: pack con destino en `/tmp`, `tar -tzf` contra los 15 archivos (package.json, README, LICENSE, 5 `src/*.js`, 7 `types/*`), dependencias reescritas en el `package.json` del tarball (`spa-server` 0.1.0, `dev-logger` 0.1.1 y las once de terceros del `catalog`), dry-run con `--access public`, e instalación del `.tgz` fuera del repo con `registerGulp`/`generateMarkdownShiki` resolviendo desde `node_modules` y pipeline real en un proyecto temporal; `pnpm build` de los dos motores del demo sin cambios.
- S6 — Docs y cierre: `references/arquitectura/01-publicacion-npm-y-starter.md`, `AGENTS.md`, `README.md` y `specs/03-spa-build.md` actualizados; spec en `Implementada` con `Resultado`, ODD cerrado con evidencia y `pnpm test` de la raíz en verde.
- S7 — Correcciones de la review nativa sobre el rango commiteado, si aparecen.
- S8 — Publicación real de `@antonydevtech/spa-build@0.1.0` en npm (`latest`), tag anotado `spa-build@0.1.0` y GitHub Release (dueño).

## Tasks

- [x] T1 — S1–S6 — inline — rama, spec 23, plan y ODD.
- [x] T2 — S1 — delegado a `gentle-ai-worker` — suite de caracterización (A1–A8 verdes; A9 rojo).
- [x] T3 — S2 — inline — logging a `dev-logger` y versión `0.1.0` (A9 verde).
- [x] T4 — S3, S4 — inline — metadata, `LICENSE`, `README.md` y `CHANGELOG.md`.
- [ ] T5 — S5 — inline — pack, auditoría del tarball, dry-run e instalación fuera del repo.
- [ ] T6 — S6 — inline — docs, verificación completa y cierre.
- [ ] T7 — S7 — `gentle-ai-worker` + docs del padre — correcciones de la review nativa.
- [ ] T8 — S8 — dueño — publicación real, tag y release.

## Log

- L1 (2026-12-26, pedido original, verbatim):

```text
Mira a ver por donde nos quedemos en la sesion anterior,
   que creo que hay arrancar la "spa-build".
   Recuerda revisar al principio el archivo  00-como-trabajar-en-este-proyecto.txt
```

- L2 (2026-12-26, arranque, verbatim):

```text
Arranca T1
```

- L7 (2026-12-26, T4): `packages/spa-build/package.json` con `0.1.0`, sin `private`, `description` nueva (sin "piloto del workspace"), `keywords`, `author`, `repository.directory: packages/spa-build`, `files: ["src", "types", "README.md", "LICENSE"]`, `publishConfig.access: public`; `exports`, `scripts.test`, `engines.node`, `license` y `dependencies` (dos `workspace:*` + once `catalog:`) sin cambios. `LICENSE` ISC 2026 copiada de `vanilla-spa-core` (`cmp` sin diferencias). `README.md` con módulos, uso desde el `gulpfile.js` (37 comunes + 3 jquery / 1 vanilla), CLI de Shiki, tabla de `spa.config.js` (incluido `extraCopy` reservado sin tarea que lo consuma), variables de entorno (`SITE_BASE`, `SPA_ENGINE`, `CHOKIDAR_USEPOLLING`, `CHOKIDAR_INTERVAL`, `NODE_ENV`), lo que espera del consumidor (incluida la nota de que los defaults de `build-paths.js` apuntan a `packages/...` del monorepo), salidas `app/`/`dist/`, logging y tipos; `CHANGELOG.md` con la entrada `0.1.0` del 2026-12-26 y fuera de `files`. Corregido el conteo en spec/plan/ODD: las dependencias de terceros son once, no diez. `package.json` válido y `pnpm --filter @antonydevtech/spa-build test`: 31/31. Sin commit; el dueño revisa.
- L6 (2026-12-26, T3): `packages/spa-build/package.json` suma `@antonydevtech/dev-logger: workspace:*` (`pnpm install` actualiza `pnpm-lock.yaml` y enlaza el paquete en `packages/spa-build/node_modules`). `create-gulp-tasks.js`: `createLogger({ scope: 'spa-build/create-gulp-tasks', version: '0.1.0' })`; las 8 llamadas `console.*` pasan a `logger.error` (safePipe, `addTsNoCheck` ×2), `logger.warn` (archivo vacío, stream no soportado), `logger.info` (sin PNG, stdout de `addTsNoCheck`) y `logger.success` (`✅ avif`). `generate-markdown-shiki.js`: `createLogger({ scope: 'spa-build/generate-markdown-shiki', version: '0.1.0' })`; los 2 `console.log` pasan a `logger.info` (mensaje por entrada y resumen). Corregido el recuento en spec/plan/ODD: eran 10 llamadas (8 + 2), no 12; la tabla de la spec ya listaba 8. `grep console.` en `src/`: sin coincidencias. `pnpm --filter @antonydevtech/spa-build test`: **31/31** (A9 verde). `pnpm test` raíz: **164/164** en siete filtros (11 + 58 + 31 + 20 + 12 + 25 + 7). `pnpm typecheck`: **1296** (baseline; el único de `packages/spa-build` es el previo de `create-gulp-tasks.js:1374`, ahora desplazado por las líneas nuevas; 0 en `test/`). `git diff --check` limpio. Sin commit; el dueño revisa.
- L5 (2026-12-26, T2): suite delegada a `gentle-ai-worker`. Creados `test/register-gulp.test.js` (A1), `test/generate-markdown-shiki.test.js` (A3, A4), `test/gulp-tasks.test.js` (A5–A7), `test/logger.test.js` (A9) y `test/helpers/spa-build-project.js` (proyectos temporales con `mkdtempSync`, limpieza en `after`, config/gulpfile temporales y runners de módulo/Gulp/CLI en subproceso con deadline y `SITE_BASE`/`SPA_ENGINE`); `test/build-paths.test.js` conserva los 2 tests de `devLogger` y suma A2; `test/dev-logger-prod.test.js` intacto (A8). `packages/spa-build/package.json`: solo `scripts.test` pasa a `node --test 'test/*.test.js'` por `test/helpers/`. `pnpm --filter @antonydevtech/spa-build test`: **31 tests, 27 pass, 4 fail**, los 4 rojos son exactamente A9 (`src/` con `console.*`, sin `createLogger` de `spa-build/create-gulp-tasks` ni `spa-build/generate-markdown-shiki`, aviso `Archivo vacío` sin `logger.warn`, CLI sin prefijo `[spa-build/generate-markdown-shiki]`); A1–A8 verdes. `pnpm test` raíz se detiene en `spa-build` por A9 (API 11/11 y `spa-server` 58/58 verdes antes). `pnpm typecheck`: 1296 (baseline), 0 en `packages/spa-build/test`. `git diff --check` limpio; sin temporales en `/tmp` ni procesos huérfanos. Sin `src/` tocado; sin commit, el dueño revisa.
- L4 (2026-12-26, decisión del dueño sobre extensibilidad): ante la consulta de escalar `spa-build` a CSS plano/Sass/Tailwind y JS/TS, el dueño eligió **opción 1**: publicar `0.1.0` con el contrato actual (estilos Sass y scripts JS ESM) tal como está planeado y extender el paquete a futuro con una **SPEC 24 (0.2.0, aditiva y retrocompatible)** que desacople las herramientas del pipeline (entradas de estilos `sass`/`css`/`tailwind`/`postcss` y de scripts con transpilación por archivo JS/TS mixto, sin bundler). Sin cambios en la spec 23 salvo dejarlo en "Qué no entra"; D8 lo registra.
- L3 (2026-12-26, T1): rama `feat/spa-build-publicacion-npm` desde `main` limpio (`0c4a400`). Creados `specs/23-publicacion-spa-build.md` (Estado `Propuesta`), `references/plan/23-publicacion-spa-build.md` y este ODD, con mirror en Engram y `todo` visible. Decisiones D1–D7 en la spec (suite `node --test` sin dependencia nueva; logging a `dev-logger` con `version: '0.1.0'`; metadata con `files: ["src", "types", "README.md", "LICENSE"]`; `exports` sin cambios y sin `bin`; `CHANGELOG.md` fuera de `files`; consumidores y defaults `packages/...` sin tocar; `types/` en el tarball sin `"types"`). Sin commit; el dueño revisa.
