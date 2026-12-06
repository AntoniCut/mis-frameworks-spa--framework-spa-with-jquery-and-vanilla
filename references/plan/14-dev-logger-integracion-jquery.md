# Plan — Integración de `@antonydevtech/dev-logger` en `jquery-spa-core`

> Estado: en definición (2026-12-06)
> Spec: `specs/14-dev-logger-integracion-jquery.md`
> Rama: `feat/dev-logger-integracion-jquery`

## Contexto

- La SPEC 13 creó `packages/dev-logger/` con `createLogger`, niveles, colores y renderizador plano, pero ningún paquete lo consume.
- `jquery-spa-core` concentra 96 `console.*` escritos a mano en diez archivos: `start.js`, el plugin v5, el loader ESM de jQuery UI y la cadena clásica de `libs/`.
- El arranque ESM y el fallback clásico imprimen formatos distintos; 37 de esas llamadas son solo `console.log('\n')` de separación.
- `spa-build` ya copia paquetes de runtime a `app/framework/` con tareas `copyFramework*`; el logger necesita la misma infraestructura.
- Los vendors minificados (`*.min.js`, `libs/jquery-ui/`) no se tocan.

## Decisión

- Copia engine-agnóstica en `buildSources` con `copyFrameworkDevLogger`; el logger sirve a los dos motores y la SPEC 15 no reabre la infra.
- Import map en los bloques `@engine:jquery` y `@engine:vanilla` de `index.html`.
- Cada archivo declara `createLogger({ scope: 'jquery-spa-core/<archivo>', version: '5.0.0' })`. Sin singleton y sin inyección por opciones.
- Mapeo semántico: `error` para fallos, `warn` para problemas recuperables (incluidos los fallbacks CDN→local que hoy usan `console.error`), `success` para confirmaciones, `info` para proceso, `debug` para módulos cargados, `section` para fases y `banner` para el arranque del plugin.
- Se eliminan los 37 `console.log('\n')`; los `section` reciben el texto sin rayas manuales. Emojis y textos se conservan.
- `level` y `color` quedan en los defaults para no ocultar nada.
- Test de `build-paths` para defaults y overrides de `devLogger`; se suma al `pnpm test` raíz.

## Estructura

```text
specs/14-dev-logger-integracion-jquery.md
references/plan/14-dev-logger-integracion-jquery.md
odd/tasks/14-dev-logger-integracion-jquery.md

spa.config.js
spa.config.js.example
index.html
packages/jquery-spa-core/package.json
packages/spa-build/src/build-paths.js
packages/spa-build/src/create-gulp-tasks.js
packages/spa-build/types/spa-build-config.d.js
packages/spa-build/types/spa-build-paths.d.js
packages/spa-build/test/build-paths.test.js
packages/spa-build/package.json
package.json

packages/jquery-spa-core/src/start.js
packages/jquery-spa-core/src/plugins/spa-with-method-load-from-jquery/v5/jquery.spa-with-method-load-from-jquery.js
packages/jquery-spa-core/src/libs/jquery-module/loader/load-jquery-ui-by-import.js
packages/jquery-spa-core/src/libs/jquery/loaders/fallback-jquery-jquery-ui.js
packages/jquery-spa-core/src/libs/jquery/core/scripts/load-jquery-by-cdn.js
packages/jquery-spa-core/src/libs/jquery/core/scripts/load-jquery-by-local.js
packages/jquery-spa-core/src/libs/jquery/core/scripts/load-jquery-by-cdn-local.js
packages/jquery-spa-core/src/libs/jquery/ui/scripts/load-jquery-ui-by-local.js
packages/jquery-spa-core/src/libs/jquery/ui/scripts/load-jquery-ui-by-cdn.js
packages/jquery-spa-core/src/libs/jquery/ui/scripts/load-jquery-ui-by-cdn-local.js

AGENTS.md
README.md
```

## Pasos

1. Crear la rama `feat/dev-logger-integracion-jquery` desde `main` limpio (`10e3f02`), la spec 14, este plan y el ODD.
2. Agregar `framework.devLogger` y `framework.devLoggerApp` a `spa.config.js` y `spa.config.js.example`.
3. Resolver `devLogger` en `build-paths.js`, tiparlo en `spa-build-config.d.js` y `spa-build-paths.d.js`, y escribir `test/build-paths.test.js` con defaults y overrides. Agregar `"test": "node --test"` a `packages/spa-build/package.json` y el filtro al `pnpm test` raíz.
4. Crear `copyFrameworkDevLogger` con `createCopyTask` y sumarla a `buildSources`, al watcher y al mapa de tareas de `create-gulp-tasks.js`.
5. Agregar la entrada `@antonydevtech/dev-logger` a los dos bloques `@engine:*` de `index.html`; declarar la dependencia `workspace:*` en `packages/jquery-spa-core/package.json` y correr `pnpm install`.
6. Verificar la infra sola: `pnpm --filter @antonydevtech/spa-build test`, `pnpm refresh` y `ls app/framework/dev-logger`.
7. Reemplazar las 20 llamadas de `start.js` y las 50 del plugin v5 con sus scopes y niveles; el banner del plugin pasa a `log.banner('cargado!!! ✅ ✅ ✅')`.
8. Reemplazar las 26 llamadas de los loaders (ESM y clásicos) y confirmar por grep que vendors y `libs/jquery-ui/` no cambiaron.
9. Actualizar `AGENTS.md` (runtime, copia, import map y regla de `libs/`) y `README.md` (import map y árbol). Cerrar la spec y el ODD.

## Verificación

| Comprobación | Esperado |
| --- | --- |
| `pnpm --filter @antonydevtech/spa-build test` | 2/2 |
| `pnpm test` | 30/30 (API 11 + `spa-server` 4 + `dev-logger` 13 + `spa-build` 2) |
| `pnpm refresh` + `ls app/framework/dev-logger` | `index.js`, `levels.js`, `renderers.js` |
| `pnpm build` + `ls dist/app/framework/dev-logger` | Copia minificada presente |
| `grep -rn "console\\." <diez archivos>` | Sin coincidencias |
| `grep -rn "console\\." packages/jquery-spa-core/src/libs/jquery-ui` | Sin cambios respecto de `main` |
| Smoke en navegador | Arranque, navegación, 404, theme y precarga sin errores nuevos |
| `git diff --check` con `core.whitespace=cr-at-eol` | Limpio |

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El logger llega a `dist/` antes del no-op | Documentado; la SPEC 16 lo reemplaza |
| La copia se olvida en el watcher y `pnpm dev` no la refresca | Se suma a `watchers` en el mismo commit |
| Un import map mal escrito rompe el arranque | La entrada se copia textual de las existentes y el smoke la valida |
| Los loaders clásicos no se ejecutan en el demo y pasan desapercibidos | Se revisan por lectura y grep; el modo clásico queda con el mismo formato |
| Cambiar niveles oculta mensajes | Todos usan `level: 'debug'` por defecto |
