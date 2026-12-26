# ODD — SPEC 24 Tipos públicos normalizados de `@antonydevtech/jquery-spa-core`, `@antonydevtech/spa-loading-effect` y `@antonydevtech/dev-logger`

Objetivo, alcance y criterios: `specs/24-tipos-paquetes-npm.md` (fuente de verdad, no se copia aquí).
Plan: `references/plan/24-tipos-paquetes-npm.md`.
Rama: `feat/tipos-paquetes-npm` desde `main` (`16c4210`). Entrega: el dueño revisa el diff; sin commit ni publish real en esta unidad.

## Specs

- S1 — Normalizar los `.d.ts` de los tres paquetes a declaraciones de módulo reales (`export function` / `export interface` / `export type`), sin `declare module '@antonydevtech/...'` ambiente ni `/// <reference path>` a `.d.js`: `dev-logger` exporta `DevLoggerLevel`, `DevLoggerConsole`, `DevLoggerOptions`, `DevLogger` y `createLogger(options: DevLoggerOptions): DevLogger`; `jquery-spa-core` exporta `JquerySpaCoreStartOptions` (`isJQueryModule?: boolean`, `initSpa: () => void`) y `start(options: JquerySpaCoreStartOptions): void`; `spa-loading-effect` exporta `effectLoadingPage(): void`. Los `.d.js` internos se conservan para el `checkJs` del monorepo.
- S2 — `dev-logger` suma `types/global.d.ts` para `./global.js`: módulo sin exports con `declare global` de `DevLogger` (`createLogger` con `typeof import('@antonydevtech/dev-logger').createLogger`), espejo de `src/global.js`.
- S3 — En cada `package.json`: campo `"types"` y condición `"types"` dentro de `"exports"` antes de `"default"` para `"."` y cada subpath publicado (`./start.js`, `./effect-loading-page.js`, `./global.js`); `"./package.json"` queda string; `files` sin cambios.
- S4 — El subpath `@antonydevtech/jquery-spa-core/libs/jquery-module/loader/load-jquery-ui-by-import.js` (import map del navegador, fuera de `"exports"`) se declara en `types/jquery-spa-core-libs.d.ts` de la raíz con `loadJQueryUILib(name: string): Promise<void>`; se quitan las referencias `/// <reference path>` redundantes de `src/engines/jquery/main.js` y `src/engines/vanilla/main.js` a los `.d.ts` normalizados (se conserva la de `vanilla-spa-core`).
- S5 — Verificación: `pnpm typecheck` sin errores nuevos contra el baseline de 1296 (0 en los tres paquetes y `src/engines`), `pnpm test` de la raíz en verde, `pack` + `tar -tzf` + `publish --dry-run --access public --no-git-checks` de los tres, consumidor temporal fuera del repo (`mktemp -d`, tarballs extraídos en `node_modules/@antonydevtech/<pkg>`, `checkJs`/`strict`/`moduleResolution: "bundler"` sin `paths`) compilando `createLogger`, `start`, `effectLoadingPage` y el global `DevLogger`, y `git diff --check` limpio.
- S6 — Cierre documental: spec 24 en `Implementada` con `Resultado`, plan 24 con evidencia, ODD y mirror Engram al día. Sin commit ni publish real; versiones sugeridas (patch) y comandos de publicación listos para el dueño.

## Tasks

- [x] T1 — S1–S6 — inline — rama `feat/tipos-paquetes-npm` y documentos (spec 24, plan 24, ODD, mirror Engram, `todo`).
- [x] T2 — S1–S4 — inline — normalizados los `.d.ts`, `types/global.d.ts`, `types/jquery-spa-core-libs.d.ts`, los tres `package.json` y las referencias de `src/engines/*/main.js`.
- [x] T3 — S5 — inline + `gentle-ai-verify` — typecheck 1296 sin diferencias, tests 166/166, pack/dry-run exit 0 y consumidor externo exit 0.
- [x] T4 — S6 — inline — cierre documental, evidencia y comandos de publicación.

## Log

- L1 (2026-12-26, pedido original, verbatim):

```text
Trabajo en dos repos:

- Monorepo (donde se cambia): /home/antonydev/antonydev-desarrollos/mis-frameworks-spa/framework-spa-with-jquery-and-vanilla
- Spike consumidor (referencia): /home/antonydev/antonydev-desarrollos/mis-frameworks-spa/skipe-framework-spa-jquery-vanilla

Objetivo: que los paquetes publicados en npm (@antonydevtech/jquery-spa-core, @antonydevtech/spa-loading-effect y @antonydevtech/dev-logger) expongan sus tipos, para que un consumidor externo como el spike no tenga que copiar declaraciones a mano.

Diagnóstico ya hecho (no lo repitas):
- Los paquetes publican la carpeta types/ en el tarball, pero su package.json no tiene campo "types" ni condición "types" dentro de "exports" (solo exports de runtime: "." -> ./src/*.js).
- Los .d.ts actuales (types/<pkg>-package.d.ts) están escritos como módulos ambiente con declare module '@antonydevtech/...' + /// <reference path> a los .d.js con @typedef. Formato pensado para el include de packages/* del monorepo; no sirven como entrada de tipos normalizada.
- El spike lo resuelve copiando types/*.d.ts a mano y mapeándolos con compilerOptions.paths en su jsconfig.json.
- spa-server y spa-build no tienen types (fuera de alcance por ahora; el spike los usa por CLI).

Alcance propuesto:
1. Normalizar los .d.ts de los 3 paquetes a declaraciones de módulo reales (export function / export interface), sacando los @typedef a .d.ts.
2. En cada package.json: agregar campo "types" y la condición "types" en "exports" para "." y subpath "./<entry>.js".
3. Verificar que el monorepo compile sin errores propios (tsc de la raíz sobre jsconfig.json) y que el tarball salga bien con pnpm --filter <pkg> pack y pnpm --filter <pkg> publish --dry-run --access public.
4. NO publicar: el npm publish real lo hago yo (npm login + 2FA). Dejar los comandos y versiones sugeridas (bump patch/minor) listos.

Seguí ODD del repo: spec en specs/NN-slug.md, rama desde main, una unidad, tests/verificación, sin commitear salvo que lo pida. Empezá leyendo AGENTS.md, jsconfig.json, packages/*/package.json y packages/*/types/.
```

- L2 (2026-12-26, T1): rama `feat/tipos-paquetes-npm` desde `main` limpio (`16c4210`). Exploración delegada a `gentle-ai-explore`: mapa de los tres paquetes (tipos actuales, exports de runtime, consumidores del monorepo, spike con `paths` y copias en `types/`, plantilla de spec/plan/ODD). Baseline `pnpm typecheck`: 1296 errores. Creados `specs/24-tipos-paquetes-npm.md` (Estado `Propuesta`), `references/plan/24-tipos-paquetes-npm.md` y este ODD; mirror en Engram y `todo` visible. Decisiones D1–D7 en la spec (nombres `*-package.d.ts` conservados; `.d.js` internos intactos; exports condicionales `types`/`default`; subpath de libs en `types/jquery-spa-core-libs.d.ts` de la raíz; `types/global.d.ts` propio para `./global.js`; sin commit ni publish real y bump patch sugerido; spike sin tocar). Sin commit.
- L3 (2026-12-26, T2): `packages/dev-logger/types/dev-logger-package.d.ts` pasa a módulo real con `export type DevLoggerLevel`, `DevLoggerConsole`, `DevLoggerOptions`, `DevLogger` y `createLogger`; nuevo `packages/dev-logger/types/global.d.ts` (`export {}` + `declare global` de `DevLogger` con `typeof import('@antonydevtech/dev-logger').createLogger`). `packages/jquery-spa-core/types/jquery-spa-core-package.d.ts` con `export interface JquerySpaCoreStartOptions` y `export function start`; `packages/spa-loading-effect/types/spa-loading-effect-package.d.ts` con `export function effectLoadingPage`. Nuevo `types/jquery-spa-core-libs.d.ts` de la raíz para `@antonydevtech/jquery-spa-core/libs/jquery-module/loader/load-jquery-ui-by-import.js` (`loadJQueryUILib`). Los tres `package.json` con `"types"` y `"exports"` condicional `{ types, default }` para `.` y cada subpath (`./global.js`, `./start.js`, `./effect-loading-page.js`), con `./package.json` string y `files` intacto. Quitadas las referencias `/// <reference>` redundantes de `src/engines/jquery/main.js` y `src/engines/vanilla/main.js` (se conserva la de `vanilla-spa-core`). Los `.d.js` internos quedan igual.
- L4 (2026-12-26, T3): `pnpm typecheck`: exit 2 con **1296** errores antes y después, 0 diferencias de conteo por archivo, 0 en `packages/dev-logger`, `packages/jquery-spa-core`, `packages/spa-loading-effect` y `src/engines`. `pnpm test` raíz: exit 0, **166/166** en siete filtros. `pack` a `/tmp`: tarballs con los `.d.ts` nuevos y `package.json` con `types`/`exports`; `@antonydevtech/dev-logger` reescrito a `0.1.1` en jquery-spa-core y spa-loading-effect. `publish --dry-run --access public --no-git-checks`: exit 0 en los tres (`There are no new packages that should be published`). Consumidor temporal en `mktemp -d` con los tarballs extraídos: `tsc` 5.9.3 (`checkJs`, `strict`, `moduleResolution: bundler`, sin `paths`) exit 0 con imports raíz, subpaths, `DevLogger` global y `@ts-expect-error` en `start({})`/`createLogger({})`. `git diff --check` limpio. Verificación independiente `gentle-ai-verify` (tarea `my4we1xs-2-a5a4`): **PASS** en S1–S5; probó también que Node resuelve los seis subpaths de runtime a sus `src/*.js` y que el subpath de libs sigue fuera de `exports` (`ERR_PACKAGE_PATH_NOT_EXPORTED`, esperado). Tarballs y temporales borrados.
- L5 (2026-12-26, T4 y cierre documental): spec 24 en `Implementada` con `Resultado`, criterios tildados, versiones patch sugeridas (`dev-logger 0.1.2`, `jquery-spa-core 0.1.1`, `spa-loading-effect 0.1.1`) y comandos de bump/pack/dry-run/publish en orden (dev-logger primero). Plan 24 con evidencia de cierre; este ODD y mirror Engram al día; sin commit ni publish real. `Risk: item 3` (contratos `exports`/tipos de tres paquetes publicados) verificado con typecheck contra baseline, tests, pack/dry-run y consumidor externo.
- L6 (2026-12-26, revisión nativa RDD): RDD on; `assess` con `escalate` item 3 → `risk: high`, `nativeRisk: unassessable` por archivos untracked. `inspect` con `untrackedScope: select` e `intendedUntracked` de los 5 archivos untracked → `ready`; `start` devolvió consentimiento `gentle-ai.review-integration.consent/v3` (13 archivos, 556 líneas), respondido por el dueño `granted` vía `answer-consent` → lineage `review-1f42b76137acadfb`, tier `high`, lentes `review-risk`, `review-readability` y `review-reliability`. Forecast de captura del grupo: `pi_host_relay`, `model_runs: 3`, lentes seleccionadas; captura con `reviewerRunAcknowledged: true` → **`approved`** (3/3 revisores, `opencode-go/kimi-k3.1-pro`). Hallazgo advisory no bloqueante `R2-001` (T1 duplicado en este ODD, líneas 18-19) corregido; sin correcciones bloqueantes ni re-review. Acknowledgement exacto ejecutado: `gentle-ai.review-acknowledged/v1`, autoridad quemada, `consumed_revision: sha256:a2a3e8d1eadf9442c2e39d4c88ecfbc9c6194b268b6f46d7a772e5d176d270e2`. `Risk: item 3` cerrado; sin commit ni publish real.
