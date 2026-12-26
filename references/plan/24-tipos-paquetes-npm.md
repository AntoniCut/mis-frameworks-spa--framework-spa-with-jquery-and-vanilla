# Plan — SPEC 24 Tipos públicos normalizados de los paquetes npm

> **Spec:** `specs/24-tipos-paquetes-npm.md`
> **Fecha:** 2026-12-26

## Archivos afectados

```text
packages/dev-logger/
  package.json                              (campo "types" + exports condicionales)
  types/
    dev-logger-package.d.ts                 (módulo real, sin declare module)
    global.d.ts                             (nuevo: declare global de DevLogger)
packages/jquery-spa-core/
  package.json                              (campo "types" + exports condicionales)
  types/jquery-spa-core-package.d.ts        (módulo real, sin declare module ni reference)
packages/spa-loading-effect/
  package.json                              (campo "types" + exports condicionales)
  types/spa-loading-effect-package.d.ts     (módulo real, sin declare module ni reference)
types/
  jquery-spa-core-libs.d.ts                 (nuevo: declaración ambiente del subpath de libs)
src/engines/
  jquery/main.js                            (quitar /// reference redundantes)
  vanilla/main.js                           (quitar /// reference redundante de spa-loading-effect)
specs/24-tipos-paquetes-npm.md              (nuevo)
references/plan/24-tipos-paquetes-npm.md    (nuevo)
odd/tasks/24-tipos-paquetes-npm.md          (nuevo)
```

## Pasos

**T1 — Rama y documentos ODD.** Rama `feat/tipos-paquetes-npm` desde `main` limpio; crear spec 24, este plan y `odd/tasks/24-tipos-paquetes-npm.md` con mirror en Engram y `todo` visible. Sin commit.

**T2 — Normalizar tipos y metadata.**

- `packages/dev-logger/types/dev-logger-package.d.ts`: convertir el contenido del `declare module` en exports de módulo reales (`DevLoggerLevel`, `DevLoggerConsole`, `DevLoggerOptions`, `DevLogger`, `createLogger`), sin wrapper ambiente.
- `packages/dev-logger/types/global.d.ts`: módulo sin exports con `declare global` de `DevLogger` (`createLogger` tipado con `typeof import('@antonydevtech/dev-logger').createLogger`).
- `packages/jquery-spa-core/types/jquery-spa-core-package.d.ts`: `export interface JquerySpaCoreStartOptions` (`isJQueryModule?: boolean`, `initSpa: () => void`) y `export function start(options: JquerySpaCoreStartOptions): void`; sin `/// <reference>` ni `declare module`.
- `packages/spa-loading-effect/types/spa-loading-effect-package.d.ts`: `export function effectLoadingPage(): void`; sin `/// <reference>` ni `declare module`.
- `types/jquery-spa-core-libs.d.ts`: `declare module '@antonydevtech/jquery-spa-core/libs/jquery-module/loader/load-jquery-ui-by-import.js'` con `loadJQueryUILib(name: string): Promise<void>`.
- Cada `package.json`: campo `"types"` y condición `"types"` en `"exports"` para `"."` y cada subpath publicado (`./start.js`, `./effect-loading-page.js`, `./global.js`), antes de `"default"`; `"./package.json"` queda string; `files` sin cambios.
- `src/engines/jquery/main.js` y `src/engines/vanilla/main.js`: quitar los `/// <reference path>` a los `.d.ts` normalizados (se conserva el de `vanilla-spa-core`, fuera de alcance).

**T3 — Verificación.**

- `pnpm typecheck` completo y comparación contra el baseline de `/tmp/typecheck-before.txt` (1296 errores): sin errores nuevos, 0 en los tres paquetes y en `src/engines`.
- `pnpm test` de la raíz.
- `pack` de los tres paquetes con destino `/tmp`, `tar -tzf` y auditoría del `package.json` empaquetado (campos `types`/`exports`, dependencias `workspace:*` reescritas).
- `publish --dry-run --access public --no-git-checks` de los tres.
- Consumidor temporal en `mktemp -d`: extraer los tarballs en `node_modules/@antonydevtech/<pkg>`, `tsconfig.json` con `checkJs`, `strict`, `moduleResolution: "bundler"` y sin `paths`; compilar imports de `createLogger`, `start`, `effectLoadingPage` y `@antonydevtech/dev-logger/global.js` (global `DevLogger`).
- `git diff --check`; limpiar tarballs y temporales.

**T4 — Cierre documental.** Actualizar spec 24 (`Implementada`, `Resultado`, criterios tildados), plan 24 (`Evidencia de cierre`), ODD 24 (log y tareas), mirror Engram y `todo`. Dejar en la respuesta los comandos de bump/publicación sugeridos (ver D6 de la spec) sin ejecutarlos.

## Verificación

```bash
pnpm typecheck
pnpm test
for pkg in dev-logger jquery-spa-core spa-loading-effect; do
    pnpm --filter "@antonydevtech/$pkg" pack --pack-destination /tmp
    tar -tzf "/tmp/antonydevtech-$pkg-<version>.tgz"
    pnpm --filter "@antonydevtech/$pkg" publish --dry-run --access public --no-git-checks
done
git diff --check
```

Más el consumidor temporal fuera del repo.

## Riesgos

- **Item 3**: cambio de contrato `exports`/tipos de tres paquetes publicados. Mitigado con typecheck contra baseline, dry-run y consumidor temporal con los tarballs reales.
- Diferencias de resolución de TypeScript entre el baseline y la condición `"types"`: se verifica que los tres paquetes y `src/engines` queden en 0 errores y que el total no crezca.

## Evidencia de cierre

Implementado en la rama `feat/tipos-paquetes-npm` sin commit. Archivos: `packages/dev-logger/{package.json,types/dev-logger-package.d.ts,types/global.d.ts}`, `packages/jquery-spa-core/{package.json,types/jquery-spa-core-package.d.ts}`, `packages/spa-loading-effect/{package.json,types/spa-loading-effect-package.d.ts}`, `types/jquery-spa-core-libs.d.ts`, `src/engines/{jquery,vanilla}/main.js`, `specs/24-tipos-paquetes-npm.md`, `references/plan/24-tipos-paquetes-npm.md`, `odd/tasks/24-tipos-paquetes-npm.md`.

Verificación observada:

- `pnpm typecheck`: exit 2, **1296** errores antes y después, 0 diferencias de conteo por archivo, 0 en los tres paquetes y en `src/engines`.
- `pnpm test`: exit 0, **166/166** (11 API + 58 spa-server + 33 spa-build + 20 dev-logger + 12 jquery-spa-core + 25 vanilla-spa-core + 7 spa-loading-effect).
- `pack` con destino `/tmp`: dev-logger `0.1.1` (incluye `types/dev-logger-package.d.ts`, `types/global.d.ts` y `types/dev-logger.d.js`), jquery-spa-core `0.1.0` (incluye `types/jquery-spa-core-package.d.ts` y `types/jquery-spa-core-start.d.js`) y spa-loading-effect `0.1.0` (incluye `types/spa-loading-effect-package.d.ts` y sus dos `.d.js`); `package.json` empaquetados con `types`/`exports` y `@antonydevtech/dev-logger` reescrito a `0.1.1`.
- `publish --dry-run --access public --no-git-checks`: exit 0 en los tres; pnpm imprimió `There are no new packages that should be published` porque las versiones actuales ya están en npm.
- Consumidor temporal en `mktemp -d` con los tarballs extraídos en `node_modules/@antonydevtech/<pkg>` y `tsc` 5.9.3 (`checkJs`, `strict`, `moduleResolution: "bundler"`, sin `paths`): exit 0 con imports de `.`, subpaths, `DevLogger` global y `@ts-expect-error` para `start({})` y `createLogger({})`.
- `git diff --check`: limpio. Verificación independiente `gentle-ai-verify`: PASS S1–S5. Revisión nativa RDD (`review-1f42b76137acadfb`, tier `high`, 3 lentes, `pi_host_relay`): **approved** con acknowledgement quemado y advisory `R2-001` corregido. Tarballs y temporales borrados.
