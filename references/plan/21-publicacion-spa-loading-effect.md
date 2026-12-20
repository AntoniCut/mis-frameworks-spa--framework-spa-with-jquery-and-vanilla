# Plan — Caracterización, logging y publicación de `@antonydevtech/spa-loading-effect@0.1.0`

> Estado: implementado (2026-12-20)
> Spec: `specs/21-publicacion-spa-loading-effect.md`
> Rama: `feat/spa-loading-effect-publicacion-npm`

## Contexto

`spa-loading-effect` es el loader inicial de la SPA: un solo export ESM de navegador, `effectLoadingPage()`, 259 líneas. Hoy está en `0.0.0`, `private: true`, sin tests, sin README ni LICENSE, con siete `console.*` crudos que la SPEC 15 dejó fuera de su alcance. Ya se publicaron `dev-logger`, `jquery-spa-core` y `vanilla-spa-core`; el orden acordado sigue con este paquete, después `spa-server` y al final `spa-build`.

El plan viejo `references/plan/publicar-spa-loading-effect-en-npm.md` (2026-11-29) describe el camino corto de publicación, pero quedó desactualizado en el paso 1 (cuenta npm, email y 2FA ya están hechos) y no menciona tests ni logging.

## Decisión

Dos unidades en una sola rama, espejo de la SPEC 20:

- **21a — caracterización + logging**: suite `node --test` con `jsdom` que congela el comportamiento observable, y migración de los siete `console.*` a `@antonydevtech/dev-logger` (decisión del dueño: D1).
- **21b — publicación**: metadata `0.1.0`, `LICENSE`, `README.md`, pack + auditoría del tarball + instalación fuera del repo. El publish real lo corre el dueño.

## Estructura

```text
packages/spa-loading-effect/
  package.json                     (metadata 0.1.0 + scripts.test + dev-logger + jsdom)
  LICENSE                          (ISC 2026, byte-idéntico a vanilla-spa-core)
  README.md                        (export, DOM, eventos, CSS fuera del paquete)
  src/
    effect-loading-page.js         (logger de dev-logger; sin console.*)
  test/
    helpers/dom.js                 (jsdom + globals, espejo de vanilla-spa-core)
    effect-loading-page.test.js    (A1–A7)
  types/                           (sin cambios)
```

Fuera de la carpeta: solo `package.json` de la raíz (`scripts.test` suma el filtro del paquete) y `references/plan/publicar-spa-loading-effect-en-npm.md` (se actualiza al estado real).

## Pasos

**T1 — rama y documentos.** Rama `feat/spa-loading-effect-publicacion-npm`, SPEC 21, este plan y `odd/tasks/21-publicacion-spa-loading-effect.md` con mirror en Engram.

**T2 — suite de caracterización (A1–A7).** `test/helpers/dom.js` con `createDom()`/`cleanupDom()`; `test/effect-loading-page.test.js` con `node:test`, timers simulados (`t.mock.timers`) y espía de consola. Script `test` en el paquete y filtro nuevo en el `pnpm test` de la raíz.

**T3 — migración a dev-logger.** `createLogger({ scope: 'spa-loading-effect/effect-loading-page', version: '0.1.0' })` a nivel de módulo; los dos separadores `console.log('\n')` se van, el header pasa a `log.banner('cargado')` y los cuatro avisos a `log.error`/`log.warn` con los mismos textos. Dependencia `"@antonydevtech/dev-logger": "workspace:*"` y `pnpm install`.

**T4 — metadata, LICENSE y README.** `version` `0.1.0`, sin `private`, `author`, `keywords`, `repository.directory`, `files`, `publishConfig.access`; `LICENSE` ISC 2026; `README.md` con export, DOM requerido, eventos, nota del CSS y dependencia.

**T5 — pack y auditoría.** `pnpm --filter @antonydevtech/spa-loading-effect pack`, `tar -tzf` contra la lista esperada, `publish --dry-run --access public` e instalación del `.tgz` en un `mktemp -d` fuera del repo. Borrar el `.tgz`.

**T6 — docs, verificación y cierre.** Actualizar `references/plan/publicar-spa-loading-effect-en-npm.md`, correr `pnpm test` y el build de los dos motores, revisar que el demo conserve su import map, marcar la spec en `Implementada` y cerrar el ODD con la evidencia.

## Verificación

```bash
pnpm --filter @antonydevtech/spa-loading-effect test
pnpm test
pnpm --filter @antonydevtech/spa-loading-effect pack
tar -tzf packages/spa-loading-effect/antonydevtech-spa-loading-effect-0.1.0.tgz
pnpm --filter @antonydevtech/spa-loading-effect publish --dry-run --access public
SPA_ENGINE=jquery pnpm build && SPA_ENGINE=vanilla pnpm build
```

## Riesgos

- **Item 5**: versión nueva en npm y dependencia de runtime nueva. Se cubre con dry-run, auditoría del tarball e instalación fuera del repo; el publish queda para el dueño.
- El efecto corre en el arranque de los dos motores: la suite y el build de ambos motores cubren el riesgo.

## Evidencia de cierre

- `pnpm --filter @antonydevtech/spa-loading-effect test`: 7/7 (A1–A7). Primer corrida con A1–A6 verdes y A7 rojo, antes de la migración a `dev-logger`.
- `pnpm test` (raíz): 84/84 en siete filtros (11 API + 4 spa-server + 5 spa-build + 20 dev-logger + 12 jquery-spa-core + 25 vanilla-spa-core + 7 spa-loading-effect).
- `pnpm typecheck`: 1296 errores, el baseline de antes del cambio; 0 en `packages/spa-loading-effect`.
- `pnpm --filter @antonydevtech/spa-loading-effect pack`: tarball con `package.json`, `README.md`, `LICENSE`, `src/effect-loading-page.js` y los tres `types/`; `dev-logger` reescrito a `0.1.1`.
- `publish --dry-run --access public --no-git-checks`: exit 0 (el árbol sin commitear es lo que obliga a `--no-git-checks`; el dueño commitea antes del publish real).
- Instalación del `.tgz` en un `mktemp -d` fuera del repo: `dev-logger@0.1.1` instalado como dependencia, `import` del paquete resuelve y el efecto corre (banner con scope y versión, `layout fade-in`, `loader fade-out`).
- `SPA_ENGINE=jquery pnpm build` y `SPA_ENGINE=vanilla pnpm build`: exit 0; `dist/app/framework/spa-loading-effect/effect-loading-page.js` presente y el import map con una sola entrada del loader.
- `git diff --check`: limpio. `grep console.` en `src/`: sin coincidencias.
- Verificación independiente (`gentle-ai-verify`): hallazgos de S1 (A4 y scope en warn/error) y S6 (docs) aplicados; S2–S4 cumplidos.
- `Risk: item 5` (publicación npm y dependencia de runtime nueva). Publish real: pendiente del dueño.
