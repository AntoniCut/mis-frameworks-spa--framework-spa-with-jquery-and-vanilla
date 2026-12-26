# SPEC 24 — Tipos públicos normalizados para `@antonydevtech/jquery-spa-core`, `@antonydevtech/spa-loading-effect` y `@antonydevtech/dev-logger`

> **Estado:** Implementada
> **Depende de:** SPEC 17 (`specs/17-publicacion-npm-dev-logger.md`), SPEC 19 (`specs/19-publicacion-jquery-spa-core.md`), SPEC 21 (`specs/21-publicacion-spa-loading-effect.md`)
> **Referencia:** `references/plan/24-tipos-paquetes-npm.md`
> **Fecha:** 2026-12-26
> **Objetivo:** Que los tres paquetes publicados expongan sus tipos por resolución normal de npm (`"types"` + condición `"types"` en `"exports"`), con `.d.ts` de módulo reales, para que un consumidor externo como el spike no copie declaraciones ni use `compilerOptions.paths`.

## Por qué existe

Los tres paquetes ya publican `types/` en el tarball, pero su `package.json` no declara `"types"` ni una condición `"types"` dentro de `"exports"`: solo tienen exports de runtime (`"." -> ./src/*.js`). Además, los `.d.ts` actuales (`types/<pkg>-package.d.ts`) son módulos ambiente (`declare module '@antonydevtech/...'`) con `/// <reference path>` a los `.d.js` con `@typedef`, un formato pensado para el `include` de `packages/*` del monorepo que no sirve como entrada de tipos normalizada.

El spike consumidor lo resuelve copiando `types/*.d.ts` a mano y mapeándolos con `compilerOptions.paths` en su `jsconfig.json`. Con `"types"` y la condición `"types"` en `"exports"`, TypeScript resuelve los tipos desde `node_modules` con `moduleResolution: "bundler"`, igual que el runtime.

`spa-server` y `spa-build` quedan fuera de alcance: el spike los usa por CLI y no tienen `types/`.

## Alcance

**Entra:**

- Normalizar los `.d.ts` de `@antonydevtech/dev-logger`, `@antonydevtech/jquery-spa-core` y `@antonydevtech/spa-loading-effect` a declaraciones de módulo reales (`export function` / `export interface` / `export type`), sin `declare module` ambiente ni `/// <reference path>` a `.d.js`.
- Agregar `types/global.d.ts` en `dev-logger` para el subpath `./global.js` (puente que publica `DevLogger` en `globalThis`).
- Agregar en cada `package.json` el campo `"types"` y la condición `"types"` dentro de `"exports"` para `"."` y cada subpath `./<entry>.js`.
- Declarar en `types/jquery-spa-core-libs.d.ts` (raíz del monorepo) el subpath de librerías que el import map del navegador resuelve y que no está en `"exports"`.
- Quitar las referencias `/// <reference path>` redundantes de `src/engines/jquery/main.js` y `src/engines/vanilla/main.js` a los `.d.ts` de los tres paquetes.
- Verificar `pnpm typecheck` contra el baseline, `pnpm test`, `pnpm --filter <pkg> pack`, `pnpm --filter <pkg> publish --dry-run --access public` y un consumidor temporal fuera del repo sin `paths` ni tipos copiados.
- Dejar documentadas las versiones sugeridas y los comandos de publicación; el publish real lo ejecuta el dueño.

**No entra:** publicar en npm, taggear, abrir PR, commitear, tocar el spike `skipe-framework-spa-jquery-vanilla`, `spa-server`, `spa-build`, `vanilla-spa-core` ni el runtime de los tres paquetes.

## Contrato

### Entradas de tipos

| Paquete | Subpath de runtime | Archivo de tipos | Símbolos exportados |
|---|---|---|---|
| `@antonydevtech/dev-logger` | `.` (`./src/index.js`) | `types/dev-logger-package.d.ts` | `DevLoggerLevel`, `DevLoggerConsole`, `DevLoggerOptions`, `DevLogger`, `createLogger` |
| `@antonydevtech/dev-logger` | `./global.js` (`./src/global.js`) | `types/global.d.ts` | módulo sin exports; `declare global` de `DevLogger` con `createLogger` |
| `@antonydevtech/jquery-spa-core` | `.` y `./start.js` (`./src/start.js`) | `types/jquery-spa-core-package.d.ts` | `JquerySpaCoreStartOptions`, `start` |
| `@antonydevtech/spa-loading-effect` | `.` y `./effect-loading-page.js` (`./src/effect-loading-page.js`) | `types/spa-loading-effect-package.d.ts` | `effectLoadingPage` |

Los `.d.js` internos (`dev-logger.d.js`, `jquery-spa-core-start.d.js`, `spa-loading-effect.d.js`, `spa-route-loaded-options.d.js`) se conservan porque el `checkJs` del monorepo los referencia desde `src/*.js`; los tipos públicos viven en los `.d.ts` y no dependen de esos `.d.js`.

`types/global.d.ts` de `dev-logger` es un módulo (`export {}`) con `declare global { var DevLogger: { createLogger: typeof import('@antonydevtech/dev-logger').createLogger } }`, espejo de lo que publica `src/global.js`.

### package.json

Cada paquete suma `"types": "./types/<archivo>.d.ts"` y convierte los subpaths publicados en objetos condicionales con `"types"` antes de `"default"`:

```json
"types": "./types/dev-logger-package.d.ts",
"exports": {
    "./package.json": "./package.json",
    ".": {
        "types": "./types/dev-logger-package.d.ts",
        "default": "./src/index.js"
    },
    "./global.js": {
        "types": "./types/global.d.ts",
        "default": "./src/global.js"
    }
}
```

```json
"types": "./types/jquery-spa-core-package.d.ts",
"exports": {
    "./package.json": "./package.json",
    ".": {
        "types": "./types/jquery-spa-core-package.d.ts",
        "default": "./src/start.js"
    },
    "./start.js": {
        "types": "./types/jquery-spa-core-package.d.ts",
        "default": "./src/start.js"
    }
}
```

```json
"types": "./types/spa-loading-effect-package.d.ts",
"exports": {
    "./package.json": "./package.json",
    ".": {
        "types": "./types/spa-loading-effect-package.d.ts",
        "default": "./src/effect-loading-page.js"
    },
    "./effect-loading-page.js": {
        "types": "./types/spa-loading-effect-package.d.ts",
        "default": "./src/effect-loading-page.js"
    }
}
```

`"./package.json"` queda como string. `files` no cambia: `types/` ya viaja en el tarball (en `dev-logger` se suma `types/global.d.ts` dentro de la misma carpeta).

### Subpath de librerías de `jquery-spa-core`

`src/engines/jquery/spa.js` importa `@antonydevtech/jquery-spa-core/libs/jquery-module/loader/load-jquery-ui-by-import.js`, un especificador que resuelve el import map del navegador contra `app/framework/jquery-spa-core/` y que no está en `"exports"` del paquete. Para no romper el `checkJs` del monorepo se declara en `types/jquery-spa-core-libs.d.ts` (carpeta `types/` de la raíz, incluida por `jsconfig.json`):

```ts
declare module '@antonydevtech/jquery-spa-core/libs/jquery-module/loader/load-jquery-ui-by-import.js' {
    export function loadJQueryUILib(name: string): Promise<void>;
}
```

No se exporta en el `package.json` del paquete ni se declara en sus tipos publicados.

### Verificación esperada

- `pnpm typecheck`: mismo baseline (**1296** errores) sin errores nuevos; **0** en `packages/dev-logger`, `packages/jquery-spa-core`, `packages/spa-loading-effect` y `src/engines`.
- `pnpm test`: verde en los siete filtros.
- `pnpm --filter <pkg> pack --pack-destination /tmp` y `tar -tzf`: el tarball incluye los `.d.ts` y el `package.json` con `"types"` y los subpaths condicionales; dependencias `workspace:*` reescritas.
- `pnpm --filter <pkg> publish --dry-run --access public --no-git-checks`: exit 0 con la versión actual.
- Consumidor temporal en `mktemp -d` fuera del repo: los tres tarballs extraídos en `node_modules/@antonydevtech/<pkg>` y un `tsconfig.json` con `checkJs`, `strict`, `moduleResolution: "bundler"` y sin `paths` compilan imports de `createLogger`, `start`, `effectLoadingPage` y `@antonydevtech/dev-logger/global.js` (global `DevLogger`).

## Plan de implementación

`references/plan/24-tipos-paquetes-npm.md`: T1 rama y documentos; T2 normalización de tipos y metadata; T3 verificación (typecheck, tests, pack/dry-run, consumidor externo); T4 cierre documental y comandos de publicación.

## Criterios de aceptación

- [x] `.d.ts` de los tres paquetes son módulos reales sin `declare module` ambiente ni referencias a `.d.js`.
- [x] `dev-logger` declara `types/global.d.ts` para `./global.js`.
- [x] Los tres `package.json` tienen `"types"` y la condición `"types"` en `"exports"` para `"."` y cada subpath publicado.
- [x] El subpath de librerías de `jquery-spa-core` sigue tipado en el monorepo sin exportarse en el paquete.
- [x] `pnpm typecheck` no agrega errores (baseline 1296; 0 en los tres paquetes y `src/engines`).
- [x] `pnpm test` de la raíz en verde.
- [x] Los tres tarballs salen con `pack` y `publish --dry-run --access public` exit 0.
- [x] El consumidor temporal fuera del repo compila sin `paths` ni declaraciones copiadas.
- [x] Spec, plan y ODD actualizados; comandos y versiones sugeridas documentados; sin commit ni publish real.

## Resultado

Implementada el 2026-12-26 (rama `feat/tipos-paquetes-npm`, sin commit): los tres paquetes exponen tipos públicos por resolución normal de npm. `dev-logger` publica `types/dev-logger-package.d.ts` (`DevLoggerLevel`, `DevLoggerConsole`, `DevLoggerOptions`, `DevLogger`, `createLogger`) y `types/global.d.ts` para `./global.js` (`declare global` de `DevLogger`); `jquery-spa-core` publica `types/jquery-spa-core-package.d.ts` (`JquerySpaCoreStartOptions`, `start`); `spa-loading-effect` publica `types/spa-loading-effect-package.d.ts` (`effectLoadingPage`). Cada `package.json` suma `"types"` y `"exports"` condicional `{ types, default }` para `"."` y cada subpath publicado, con `"./package.json"` como string y `files` sin cambios. El subpath de librerías de `jquery-spa-core` que resuelve el import map del navegador queda declarado en `types/jquery-spa-core-libs.d.ts` de la raíz; se quitaron las referencias `/// <reference>` redundantes de `src/engines/{jquery,vanilla}/main.js`.

Verificación: `pnpm typecheck` con **1296** errores (mismo baseline, 0 diferencias por archivo, 0 en los tres paquetes y `src/engines`); `pnpm test` raíz **166/166** en siete filtros; `pack` de los tres con los `.d.ts` en el tarball y `workspace:*` reescrito a `0.1.1`; `publish --dry-run --access public --no-git-checks` exit 0; consumidor temporal en `/tmp` con los tarballs extraídos y `checkJs`/`strict`/`moduleResolution: "bundler"` sin `paths` compilando imports raíz, subpaths y el global `DevLogger` (exit 0, con `@ts-expect-error` para `start({})` y `createLogger({})`); `git diff --check` limpio. Verificación independiente `gentle-ai-verify` (tarea `my4we1xs-2-a5a4`): PASS en S1–S5. Revisión nativa RDD (`lineage review-1f42b76137acadfb`, tier `high`, lentes risk/readability/reliability, 3 model runs por `pi_host_relay`): **approved** con acknowledgement quemado (`gentle-ai.review-acknowledged/v1`, `consumed_revision sha256:a2a3e8d1…`); único advisory no bloqueante `R2-001` (T1 duplicado en el ODD) corregido.

Versiones sugeridas para publicar (patch, solo tipos/metadata, runtime intacto): `dev-logger` `0.1.1 -> 0.1.2`, `jquery-spa-core` `0.1.0 -> 0.1.1`, `spa-loading-effect` `0.1.0 -> 0.1.1`. Publicar `dev-logger` primero porque los otros dos lo declaran en `dependencies`:

```bash
(cd packages/dev-logger && npm version patch --no-git-tag-version)
(cd packages/jquery-spa-core && npm version patch --no-git-tag-version)
(cd packages/spa-loading-effect && npm version patch --no-git-tag-version)
for pkg in dev-logger jquery-spa-core spa-loading-effect; do
    pnpm --filter "@antonydevtech/$pkg" pack --pack-destination /tmp
    pnpm --filter "@antonydevtech/$pkg" publish --dry-run --access public --no-git-checks
done
pnpm --filter @antonydevtech/dev-logger publish --access public
pnpm --filter @antonydevtech/jquery-spa-core publish --access public
pnpm --filter @antonydevtech/spa-loading-effect publish --access public
```

La publicación real requiere `npm login` + 2FA y la ejecuta el dueño.

## Verificación

```bash
pnpm typecheck
pnpm test
for pkg in dev-logger jquery-spa-core spa-loading-effect; do
    pnpm --filter "@antonydevtech/$pkg" pack --pack-destination /tmp
    pnpm --filter "@antonydevtech/$pkg" publish --dry-run --access public --no-git-checks
done
```

Más el listado de cada tarball y la compilación del consumidor temporal en `mktemp -d`.

## Decisiones

- **D1** — Se conservan los nombres `types/<pkg>-package.d.ts` como entrada de tipos y se referencian desde `"types"` y `"exports"`; se evita renombrar archivos ya publicados y referencias del monorepo.
- **D2** — Los `.d.js` con `@typedef` quedan como tipos internos del `checkJs` del monorepo; los tipos de la API pública se declaran en los `.d.ts` como `export interface` / `export type` sin depender de ellos.
- **D3** — `"exports"` usa objetos condicionales `{ "types": ..., "default": ... }`; `"./package.json"` queda como string. `"types"` se agrega también a nivel raíz para clientes que no leen `"exports"`.
- **D4** — El subpath `libs/.../load-jquery-ui-by-import.js` se declara en `types/jquery-spa-core-libs.d.ts` de la raíz porque es una resolución del import map del monorepo, no un export publicado de Node.
- **D5** — `./global.js` de `dev-logger` tiene tipos propios (`types/global.d.ts`) con el `declare global` de `DevLogger`; no comparte el archivo de `"."` para no afirmar exports que el puente no tiene.
- **D6** — Sin commit ni publish real. Versiones sugeridas (patch, solo metadata/tipos, runtime intacto): `dev-logger` `0.1.1 -> 0.1.2`, `jquery-spa-core` `0.1.0 -> 0.1.1`, `spa-loading-effect` `0.1.0 -> 0.1.1`. Orden de publicación: `dev-logger` primero porque los otros dos lo declaran en `dependencies`.
- **D7** — El spike no se modifica; su caso se cubre con un consumidor temporal en `/tmp` que instala los tarballs y compila sin `paths`.

## Riesgos

- **Item 3** (contratos que consumen terceros): cambia el `"exports"` de tres paquetes publicados (de string a condición `"types"` + `"default"`) y la forma de su entrada de tipos. Mitigación: `pnpm typecheck` contra baseline, pack + auditoría del tarball, `publish --dry-run --access public` y compilación de un consumidor temporal fuera del repo con los tarballs reales.
- Los `.d.ts` nuevos se resuelven por la condición `"types"` del `exports` a través del symlink de `node_modules/@antonydevtech/*`; si TypeScript no la tomara, el monorepo perdería tipos. Mitigación: quitar las referencias `/// <reference path>` redundantes de `src/engines/*/main.js` y verificar 0 errores en `src/engines`.
- Duplicación entre `.d.js` internos y `.d.ts` públicos en `JquerySpaCoreStartOptions` y las interfaces de `dev-logger`: se acepta para no tocar la maquinaria JSDoc de `src/`; cualquier cambio de API debe tocar ambos.

## Qué **no** entra en esta spec

- Publicar en npm, tag anotado, GitHub Release, PR o commit.
- `spa-server`, `spa-build`, `vanilla-spa-core` y sus `types/`.
- Modificar el runtime de `dev-logger`, `jquery-spa-core` o `spa-loading-effect`.
- Cambiar el spike `skipe-framework-spa-jquery-vanilla` ni su `jsconfig.json`/`types/`.
- Agregar un `bin` o exports nuevos de runtime.
