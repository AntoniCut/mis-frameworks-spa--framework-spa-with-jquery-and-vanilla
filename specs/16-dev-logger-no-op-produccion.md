# SPEC 16 — No-op de producción de `@antonydevtech/dev-logger`

> **Estado:** Implementada
> **Depende de:** SPEC 14 (`specs/14-dev-logger-integracion-jquery.md`), SPEC 15 (`specs/15-dev-logger-integracion-vanilla-server-src.md`)
> **Referencia:** `references/plan/16-dev-logger-no-op-produccion.md`
> **Fecha:** 2026-12-06
> **Objetivo:** Publicar un entrypoint no-op en `dist/` que reemplace al logger de desarrollo sin cambiar el import map, conservando solo `console.warn` y `console.error` con prefijo de scope.

## Por qué existe

La SPEC 14 publicó `@antonydevtech/dev-logger` en `app/framework/dev-logger/` y la SPEC 15 extendió su uso a `vanilla-spa-core`, `spa-server` y `src/`. En ambas se dejó registrado que el logger completo viaja a `dist/` hasta que exista el no-op de producción.

El requisito del proyecto es explícito:

> En produccion no quiero logger. solo los console.warn y console.error para saber errores.

Con el logger actual, producción ejecuta y envía `levels.js`, `renderers.js` y `index.js` completos, con banner, `%c`, niveles y métodos de desarrollo. Esta spec define el swap, la señal que lo activa y qué sobrevive.

## Alcance

**Entra:**

- Crear `packages/dev-logger/src/index.prod.js` como entrypoint no-op sin imports de `levels.js` ni `renderers.js`.
- Mantener el logger congelado y los siete métodos de la API, con `banner`, `section`, `debug`, `info` y `success` como no-op.
- Conservar `warn` y `error` como `console.warn('[scope]', ...args)` y `console.error('[scope]', ...args)`, sin `%c` y sin filtro por nivel.
- Aceptar `console` inyectable para tests y tolerar `scope` ausente sin lanzar.
- Crear el helper `swapDevLoggerEntry()` y la tarea `publishDevLoggerNoop` en `spa-build`.
- Reemplazar `dist/app/framework/dev-logger/index.js` por el no-op y borrar `index.prod.js`, `levels.js` y `renderers.js` de `dist/`.
- Conservar `dist/app/framework/dev-logger/global.js` para los scripts clásicos.
- Mantener intacto el import map de `index.html` y de `dist/index.html`.
- Tests de `dev-logger` y de `spa-build` con `node:test`.
- Documentar el swap, la señal y el alcance en `AGENTS.md` y `README.md`.
- Crear la spec, el plan y el ODD de la unidad.

**Fuera de alcance:**

- Reescribir el import map de `index.html` o de `dist/index.html`.
- Usar `NODE_ENV` o `spa.config.js` como señal del swap.
- Publicar `@antonydevtech/dev-logger` en npm (`private`, `files`, `publishConfig`, README, `pnpm pack`): SPEC 17.
- Cambiar la API, los niveles, los colores o los renderizadores del logger de desarrollo.
- Migrar los `console.*` de `spa-loading-effect`, `spa-build`, `api/` o vendors minificados.
- Convertir scripts clásicos a módulos o cambiar su modo de carga.
- Cambiar el navbar, las rutas, las páginas o los estilos.

## Contrato

### Decisión del swap

| Pieza | Decisión |
| --- | --- |
| Mecanismo | Entrypoint estable: `dist/app/framework/dev-logger/index.js` se reemplaza por el no-op. |
| Import map | No se toca. Sigue resolviendo `@antonydevtech/dev-logger` a `./app/framework/dev-logger/index.js`. |
| Archivos en `dist/` | `index.js` (no-op) y `global.js`. Se borran `index.prod.js`, `levels.js` y `renderers.js`. |
| `app/` | Conserva el logger completo de desarrollo. |
| `global.js` | Importa el especificador bare, así que el swap alcanza también a los scripts clásicos. |

### Señal

La señal es la tarea `build`. No se usa `NODE_ENV` ni una clave nueva en `spa.config.js`:

- `pnpm build` y `gulp build` publican siempre el no-op.
- `pnpm refresh`, `pnpm dev` y `watchSrc` mantienen el logger de desarrollo en `app/`.
- Una variable de entorno olvidada no puede publicar el logger por accidente.
- No existe un modo "build con logger"; para depurar se usa `app/` con `pnpm dev`.

### Contrato del no-op

`packages/dev-logger/src/index.prod.js`:

```js
import { createLogger } from '@antonydevtech/dev-logger';

const log = createLogger({
    scope: 'jquery-spa-core/start',
    version: '5.0.0',
});

log.banner();          // no-op
log.section('Routing'); // no-op
log.debug('detalle');   // no-op
log.info('estado');     // no-op
log.success('listo');   // no-op
log.warn('aviso');      // console.warn('[jquery-spa-core/start]', 'aviso')
log.error('fallo');     // console.error('[jquery-spa-core/start]', 'fallo')
```

| Método | Producción |
| --- | --- |
| `banner(message?)` | No-op. |
| `section(title?)` | No-op. |
| `debug(...args)` | No-op. |
| `info(...args)` | No-op. |
| `success(...args)` | No-op. |
| `warn(...args)` | `console.warn('[scope]', ...args)`; si no hay scope, `console.warn(...args)`. |
| `error(...args)` | `console.error('[scope]', ...args)`; si no hay scope, `console.error(...args)`. |

- El logger devuelto está congelado.
- No hay validación de `scope`, `version`, `level`, `color` ni `console`: producción no debe fallar por una opción de logging.
- `level: 'silent'` no silencia `warn` ni `error`.
- Los argumentos se pasan crudos, sin `JSON.stringify`.
- Si la consola inyectada no expone `warn` o `error`, el método no hace nada; no cae en `log`.
- El prefijo `[scope]` es texto plano; no usa `%c`, colores, banner ni separadores.

### Flujo del build

1. `copyFrameworkDevLogger` copia `packages/dev-logger/src/**/*` a `app/framework/dev-logger/`, incluido `index.prod.js`.
2. `minifyAllJs` minifica todo el JavaScript de `app/` hacia `dist/`.
3. `publishDevLoggerNoop` corre después del `parallel` de minificado:
   - calcula `dist/app/framework/dev-logger/`;
   - si la carpeta no existe, no hace nada;
   - si existe y falta `index.prod.js`, falla con un error que nombra el archivo;
   - copia `index.prod.js` sobre `index.js`;
   - borra `index.prod.js`;
   - borra `levels.js` y `renderers.js` si existen;
   - conserva `global.js`.
4. `dist/index.html` conserva el import map actual.

### Tests

- `packages/dev-logger/test/dev-logger-prod.test.js`:
  - logger congelado;
  - `banner`, `section`, `debug`, `info` y `success` no tocan la consola;
  - `warn` y `error` usan `console.warn`/`console.error` con prefijo y argumentos crudos;
  - `scope` ausente no lanza y no agrega prefijo;
  - `level: 'silent'` no silencia `warn`/`error`;
  - una consola sin `warn`/`error` no lanza ni cae en `log`;
  - la fuente de `index.prod.js` no tiene imports.
- `packages/spa-build/test/dev-logger-prod.test.js`:
  - `swapDevLoggerEntry()` reemplaza `index.js`, borra `index.prod.js`, `levels.js` y `renderers.js`, y conserva `global.js`;
  - falla si existe la carpeta pero falta `index.prod.js`;
  - no hace nada si la carpeta no existe.
- `pnpm test` ejecuta ambos paquetes sin cambiar scripts.

## Plan de implementación

1. Crear la rama `feat/dev-logger-no-op-produccion`, esta spec, el plan y el ODD.
2. Crear `index.prod.js` y su test; correr `pnpm --filter @antonydevtech/dev-logger test`.
3. Crear el helper `swapDevLoggerEntry()`, sus tipos y su test; sumar la tarea `publishDevLoggerNoop` al `build` después del minificado.
4. Actualizar `AGENTS.md` y `README.md`; correr `pnpm test`, `pnpm build` con jquery y vanilla, `pnpm preview`, smoke en dev y `git diff --check`; cerrar spec y ODD.

## Criterios de aceptación

- [x] Existe `packages/dev-logger/src/index.prod.js` y no importa `levels.js` ni `renderers.js`.
- [x] `createLogger` devuelve un logger congelado con los siete métodos.
- [x] `banner`, `section`, `debug`, `info` y `success` son no-op en producción.
- [x] `warn` y `error` llaman a `console.warn`/`console.error` con prefijo `[scope]` y argumentos crudos.
- [x] `scope` ausente, `level: 'silent'` y una consola sin `warn`/`error` no rompen.
- [x] `pnpm build` deja `dist/app/framework/dev-logger/` con solo `index.js` y `global.js`.
- [x] `dist/app/framework/dev-logger/index.js` conserva las llamadas `warn`/`error` de la consola y no contiene `%c`, banner ni `LEVELS`.
- [x] `dist/index.html` conserva el import map hacia `./app/framework/dev-logger/index.js`.
- [x] `app/framework/dev-logger/` conserva el logger completo de desarrollo.
- [x] Los tests de `dev-logger` y `spa-build` pasan con `pnpm test`.
- [x] `SPA_ENGINE=jquery pnpm build` y `SPA_ENGINE=vanilla pnpm build` terminan sin errores.
- [x] Smoke en `pnpm preview`: sin banner ni `info`/`debug`/`success`; solo warn/error si se provoca.
- [x] Smoke en `pnpm dev`: el logger completo sigue mostrando scopes.
- [x] `AGENTS.md` y `README.md` documentan el swap, la señal y qué sobrevive.
- [x] `git diff --check` limpio con `core.whitespace=cr-at-eol`.

## Verificación

| Comando / comprobación | Resultado |
| --- | --- |
| `pnpm --filter @antonydevtech/dev-logger test` | 20/20 (13 existentes + 7 del no-op, 2026-12-06) |
| `pnpm --filter @antonydevtech/spa-build test` | 5/5 (2 existentes + 3 del swap, 2026-12-06) |
| `pnpm test` | 40/40: API 11 + `spa-server` 4 + `spa-build` 5 + `dev-logger` 20 (2026-12-06) |
| `SPA_ENGINE=jquery pnpm build` | OK; `dist` con `global.js` e `index.js` (2026-12-06) |
| `SPA_ENGINE=vanilla pnpm build` | OK; `dist` con `global.js` e `index.js` (2026-12-06) |
| `ls dist/app/framework/dev-logger` | `global.js`, `index.js` (2026-12-06) |
| `dist/index.html` import map | `./app/framework/dev-logger/index.js` en ambos motores (2026-12-06) |
| `dist/app/framework/dev-logger/index.js` | Conserva `warn`/`error`; sin `%c`, banner ni `LEVELS` (2026-12-06) |
| Smoke `pnpm preview` | 0 errores; 2 warn del no-op con `[vanilla-spa-core/spa-loader-content-html]`; sin banner ni `info`/`debug`/`success` (2026-12-06) |
| Smoke `pnpm dev` | 16 mensajes con scopes, banner, `section`, `success` y `debug`; 0 errores (2026-12-06) |
| `AGENTS.md` y `README.md` | Swap, señal y supervivencia documentados (2026-12-06) |
| `git diff --check` | Limpio (2026-12-06) |

## Decisiones

- **Sí:** entrypoint estable en `dist/`; el import map no se toca y el `global.js` queda cubierto por el especificador bare.
- **Sí:** la tarea `build` es la señal; no se usa `NODE_ENV` ni `spa.config.js`.
- **Sí:** borrar `index.prod.js`, `levels.js` y `renderers.js` de `dist/`; producción no envía el logger.
- **Sí:** conservar solo `warn` y `error` con prefijo `[scope]`; el resto es no-op.
- **Sí:** el no-op no valida opciones y tolera `scope` ausente; producción no debe fallar por logging.
- **Sí:** `console` inyectable para testear sin tocar la consola real.
- **Sí:** test del helper del build con carpeta temporal y test unitario del no-op.
- **No:** reescribir el import map.
- **No:** usar `NODE_ENV` o `spa.config.js`.
- **No:** mantener un modo "build con logger".
- **No:** tocar `spa-loading-effect`, `spa-server`, `api/` ni vendors.
- **No:** publicar en npm.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `index.prod.js` falta o el nombre cambia | El build falla con un error que nombra el archivo; el test del helper cubre el caso. |
| `terser` altera el export del no-op | El test del build y la inspección de `dist/index.js` verifican `console.warn`/`console.error` y el export. |
| Queda una referencia directa a `levels.js` o `renderers.js` | Se borran y se verifica con grep; hoy solo los importa el logger de desarrollo. |
| `app/` conserva `index.prod.js` y confunde | Es un archivo pequeño que no se carga; se documenta que solo lo usa el build. |
| El import map se rompe al minificar | `minifyRootIndex` no se toca; se verifica `dist/index.html` en ambos motores. |
| `spa-loading-effect` sigue con `console.log('\n')` y un banner `warn` | Fuera de alcance; se registra como follow-up separado. |
| Un `index.js` cacheado sirve el logger viejo tras desplegar | El archivo cambia de contenido en cada build; el navegador revalida según la política del servidor. |
| Archivos futuros del logger no se borran | La lista es explícita; si el paquete crece, se actualiza el helper y su test. |

## Qué **no** entra en esta spec

- Reescribir el import map o cambiar `index.html`.
- Usar `NODE_ENV` o `spa.config.js` como señal.
- Publicar `@antonydevtech/dev-logger` en npm.
- Migrar `spa-loading-effect`, `spa-build` o `api/`.
- Cambiar la API del logger de desarrollo.
- Tocar vendors minificados o `libs/jquery-ui/`.
- Cambiar el navbar, las rutas, las páginas o los estilos.
