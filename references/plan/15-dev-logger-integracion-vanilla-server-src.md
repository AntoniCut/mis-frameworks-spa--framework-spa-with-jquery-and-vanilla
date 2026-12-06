# Plan — Adopción de `@antonydevtech/dev-logger` en `vanilla-spa-core`, `spa-server` y `src/`

> Estado: en implementación (2026-12-06)
> Spec: `specs/15-dev-logger-integracion-vanilla-server-src.md`
> Rama: `feat/dev-logger-integracion-vanilla-server-src`

## Contexto

- La SPEC 14 dejó `@antonydevtech/dev-logger` copiado a `app/framework/dev-logger/`, resuelto por el import map y usado por `jquery-spa-core`.
- Siguen con `console.*`: `vanilla-spa-core` (32), `spa-server` (24) y `src/` (108).
- `dev-logger` es ESM-only. Los scripts clásicos de `src/` (`.cjs.js` y `tooltips.js`) no pueden importarlo; el framework los carga como clásicos y las demos existen para mostrar esa diferencia.
- El usuario aprobó un puente global mínimo para que los clásicos usen el mismo logger, sin convertirlos a módulos.

## Decisión

- `packages/dev-logger/src/global.js` publica `globalThis.DevLogger = Object.freeze({ createLogger })`.
- El puente se carga en `index.html`, dentro de cada bloque `@engine:*`, después del import map y antes del entry del motor. No se repite en cada ruta: el shell garantiza orden y una sola carga.
- El puente importa `@antonydevtech/dev-logger` (bare), no `./index.js`, para que el swap de la SPEC 16 lo cubra.
- `copyFrameworkDevLogger` ya publica `src/**/*`; no se toca `spa-build`, `spa.config.js` ni el import map.
- Scopes: `vanilla-spa-core/spa-loader-content-html`, `spa-server/<archivo>` y `site/...` para el sitio. Versiones: `5.0.0` motores, `0.0.0` `spa-server`, `1.0.0` sitio.
- Mapeo semántico: `error` para fallos, `warn` para problemas recuperables, `success` para operaciones completadas, `info` para proceso/estado, `debug` para carga de módulos/scripts, `section` para separadores y `banner` para el arranque del motor vanilla.
- Se eliminan los 41 `console.log('\n')`; los `section`/`banner` reciben el texto sin rayas manuales. Emojis y textos se conservan.
- `level` y `color` quedan en los defaults.

## Estructura

```text
specs/15-dev-logger-integracion-vanilla-server-src.md
references/plan/15-dev-logger-integracion-vanilla-server-src.md
odd/tasks/15-dev-logger-integracion-vanilla-server-src.md

package.json
pnpm-lock.yaml
index.html
packages/dev-logger/package.json
packages/dev-logger/src/global.js
packages/vanilla-spa-core/package.json
packages/vanilla-spa-core/src/spa-loader-content-html.js
packages/spa-server/package.json
packages/spa-server/src/dev-server.js
packages/spa-server/src/preview-server.js
packages/spa-server/src/stop-dev-server.js
packages/spa-server/src/stop-preview-server.js
packages/spa-server/src/stop-server-helpers.js

src/engines/jquery/spa.js
src/engines/vanilla/spa.js
src/scripts/pages/home.esm.js
src/scripts/pages/home.cjs.js
src/scripts/pages/stack/astro-page.esm.js
src/scripts/pages/stack/astro-page.cjs.js
src/scripts/pages/stack/css-page.esm.js
src/scripts/pages/stack/css-page.cjs.js
src/scripts/pages/stack/home.esm.js
src/scripts/pages/stack/home.cjs.js
src/scripts/pages/stack/html-page.esm.js
src/scripts/pages/stack/html-page.cjs.js
src/scripts/pages/stack/javascript-page.esm.js
src/scripts/pages/stack/javascript-page.cjs.js
src/scripts/pages/stack/jquery-page.esm.js
src/scripts/pages/stack/jquery-page.cjs.js
src/scripts/pages/stack/jquery-ui-page.esm.js
src/scripts/pages/stack/jquery-ui-page.cjs.js
src/scripts/pages/stack/react-page.esm.js
src/scripts/pages/stack/react-page.cjs.js
src/scripts/tooltips.js

AGENTS.md
README.md
```

## Pasos

1. Crear la rama `feat/dev-logger-integracion-vanilla-server-src`, la spec 15, este plan y el ODD.
2. Crear `global.js` con su banner y comentarios; exportarlo en `packages/dev-logger/package.json`; declarar la dependencia workspace en la raíz, `vanilla-spa-core` y `spa-server`; agregar el tag del puente a los dos bloques de `index.html`; `pnpm install`.
3. Verificar el puente: `pnpm refresh` y `ls app/framework/dev-logger`; `resolveEngineShell` para jquery y vanilla.
4. Migrar `vanilla-spa-core`: 32 llamadas, un logger de módulo, `node --check`.
5. Migrar `spa-server`: 24 llamadas en cinco archivos, `node --check` y arranque de dev/preview.
6. Migrar `src/` ESM: los dos motores y los nueve `.esm.js`, con logger por archivo.
7. Migrar `src/` clásico: `tooltips.js` y los nueve `.cjs.js` con `globalThis.DevLogger`.
8. Actualizar docs, correr `pnpm test`, `pnpm refresh` con cada motor, `pnpm build`, smoke en navegador y `git diff --check`; cerrar spec y ODD.

## Verificación

| Comprobación | Esperado |
| --- | --- |
| `pnpm test` | 30/30 (API 11 + `spa-server` 4 + `spa-build` 2 + `dev-logger` 13) |
| `pnpm refresh` + `ls app/framework/dev-logger` | `global.js`, `index.js`, `levels.js`, `renderers.js` |
| `resolveEngineShell` + `JSON.parse` del import map | Puente y logger presentes en jquery y vanilla |
| `pnpm build` + `ls dist/app/framework/dev-logger` | `global.js` minificado presente |
| `grep -rn "console\\." <27 archivos>` | Sin coincidencias |
| Smoke jquery | Home y `demos/frontend/jquery` con `site/pages/home-cjs`, `site/pages/home-esm` y `site/scripts/tooltips` |
| Smoke vanilla | Home con `site/pages/home-cjs`, `site/pages/home-esm` y `vanilla-spa-core/spa-loader-content-html` |
| `pnpm preview` sobre `dist/` | Arranca sin errores y con el tag del puente |
| `git diff --check` con `core.whitespace=cr-at-eol` | Limpio |

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El puente no carga antes de un clásico | Tag antes del entry; smoke en home con `.cjs.js` |
| La SPEC 16 no cubre el puente | Import bare; el swap del import map lo alcanza |
| `checkJs` con `globalThis.DevLogger` | Cast JSDoc con propiedad opcional |
| Cambio visual de los separadores | Se eliminan los `\n` y las rayas manuales de `section`/`banner` |
| El logger viaja a `dist/` | Documentado; la SPEC 16 lo reemplaza |
