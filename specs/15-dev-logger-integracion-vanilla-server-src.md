# SPEC 15 — Adopción de `@antonydevtech/dev-logger` en `vanilla-spa-core`, `spa-server` y `src/`

> **Estado:** Implementada, pendiente de commit del usuario
> **Depende de:** SPEC 14 (`specs/14-dev-logger-integracion-jquery.md`)
> **Referencia:** `references/plan/15-dev-logger-integracion-vanilla-server-src.md`
> **Fecha:** 2026-12-06
> **Objetivo:** Extender el patrón de la SPEC 14 a `vanilla-spa-core`, `spa-server` y `src/`, con un puente global mínimo para los scripts clásicos, sin reabrir la infraestructura de copia, rutas ni import map.

## Por qué existe

La SPEC 14 dejó `@antonydevtech/dev-logger` publicado en `app/framework/dev-logger/` y migró `jquery-spa-core`, pero el resto del runtime sigue con `console.*` escritos a mano: el motor vanilla, el servidor de desarrollo y todo el sitio. El framework carga scripts clásicos y módulos, sobre todo en las demos, y un script clásico no puede importar un paquete ESM. Sin un puente, la adopción quedaría a medias y el formato seguiría siendo distinto según el punto de entrada.

La SPEC 15 completa la adopción y deja el no-op de producción (SPEC 16) y la publicación en npm (SPEC 17) para sus specs.

## Alcance

**Entra:**

- Puente global `packages/dev-logger/src/global.js` que publica `globalThis.DevLogger` con `createLogger` congelado.
- Export `./global.js` en `packages/dev-logger/package.json`; la copia existente lo publica en `app/framework/dev-logger/global.js` sin tocar `spa-build`.
- Carga del puente en los bloques `@engine:jquery` y `@engine:vanilla` de `index.html`, después del import map y antes del entry del motor.
- Dependencia `@antonydevtech/dev-logger` en la raíz (`devDependencies`), en `packages/vanilla-spa-core/package.json` y en `packages/spa-server/package.json`; actualización de `pnpm-lock.yaml`.
- Migración de `packages/vanilla-spa-core/src/spa-loader-content-html.js` (32 llamadas).
- Migración de los cinco archivos con `console.*` de `packages/spa-server/src/` (24 llamadas).
- Migración de los dos motores del sitio y de los 18 scripts de demo de `src/` (108 llamadas): 42 en módulos ESM y 66 en scripts clásicos.
- Scope y versión por archivo; niveles semánticos según la tabla de esta spec.
- Documentar el puente, los scopes y el modo clásico en `AGENTS.md` y `README.md`.
- Inventario previo y destino por archivo.

**Fuera de alcance:**

- `packages/spa-loading-effect/` (7 llamadas): no figura en el alcance de la SPEC 15.
- `packages/spa-build/` (10 llamadas), `api/` (3 llamadas) y vendors minificados.
- El no-op de producción `index.prod.js` y la señal de entorno (SPEC 16).
- Publicar `@antonydevtech/dev-logger` en npm (SPEC 17).
- Cambiar la API, los niveles o los renderizadores de `dev-logger`.
- Convertir los scripts clásicos a módulos: las demos `.cjs.js` existen para mostrar la carga clásica frente a la ESM.
- Cambiar el import map, `spa.config.js`, `spa-build` o la tarea `copyFrameworkDevLogger`.
- Cambiar textos de los mensajes más allá de quitar separadores `\n` y las rayas manuales de `section`.
- Tocar navbar, rutas, páginas o estilos.

## Contrato

### Puente global para scripts clásicos

`packages/dev-logger/src/global.js` importa el paquete por su especificador bare y publica una fábrica congelada:

```js
import { createLogger } from '@antonydevtech/dev-logger';

/** @type {typeof globalThis & { DevLogger?: Readonly<{ createLogger: typeof createLogger }> }} */
const globalScope = globalThis;

globalScope.DevLogger = Object.freeze({ createLogger });
```

- El import bare, no `./index.js`, para que el swap del import map de la SPEC 16 alcance también al puente.
- No es un registro de instancias ni un monkey-patch de `console`: es una fábrica congelada, una sola vez por documento.
- Los scripts clásicos lo consumen así:

```js
const log = globalThis.DevLogger.createLogger({
    scope: 'site/pages/home-cjs',
    version: '1.0.0',
});
```

### Carga en el shell

Cada bloque `@engine:*` de `index.html` carga el puente después del import map y antes del entry:

```html
<script type="importmap">
{
    "imports": {
        "@antonydevtech/dev-logger": "./app/framework/dev-logger/index.js"
    }
}
</script>

<script type="module" src="app/framework/dev-logger/global.js"></script>
<script type="module" src="app/engines/<engine>/main.js"></script>
```

- El orden es obligatorio: el import map tiene que existir antes del puente y el puente antes del entry del motor. Los scripts de ruta se cargan después, así que `DevLogger` ya está disponible.
- `resolveEngineShell` conserva el bloque del motor elegido; el puente no requiere cambios en `spa-server` ni en `spa-build`.
- La copia `copyFrameworkDevLogger` publica `packages/dev-logger/src/**/*`, así que `global.js` llega solo a `app/framework/dev-logger/` y a `dist/`.

### Scope y versión

| Archivo | `scope` | `version` |
| --- | --- | --- |
| `packages/vanilla-spa-core/src/spa-loader-content-html.js` | `vanilla-spa-core/spa-loader-content-html` | `5.0.0` |
| `packages/spa-server/src/dev-server.js` | `spa-server/dev-server` | `0.0.0` |
| `packages/spa-server/src/preview-server.js` | `spa-server/preview-server` | `0.0.0` |
| `packages/spa-server/src/stop-dev-server.js` | `spa-server/stop-dev-server` | `0.0.0` |
| `packages/spa-server/src/stop-preview-server.js` | `spa-server/stop-preview-server` | `0.0.0` |
| `packages/spa-server/src/stop-server-helpers.js` | `spa-server/stop-server-helpers` | `0.0.0` |
| `src/engines/jquery/spa.js` | `site/engines/jquery` | `1.0.0` |
| `src/engines/vanilla/spa.js` | `site/engines/vanilla` | `1.0.0` |
| `src/scripts/pages/home.esm.js` | `site/pages/home-esm` | `1.0.0` |
| `src/scripts/pages/stack/<nombre>.esm.js` | `site/pages/stack/<nombre>-esm` | `1.0.0` |
| `src/scripts/pages/home.cjs.js` | `site/pages/home-cjs` | `1.0.0` |
| `src/scripts/pages/stack/<nombre>.cjs.js` | `site/pages/stack/<nombre>-cjs` | `1.0.0` |
| `src/scripts/tooltips.js` | `site/scripts/tooltips` | `1.0.0` |

- `vanilla-spa-core` usa `5.0.0` por la misma razón que `jquery-spa-core` en la SPEC 14: es la generación del motor, no el `0.0.0` provisional del `package.json`.
- `spa-server` usa la versión declarada por su `package.json`; no imprime banner, así que la versión solo queda como contrato.
- Los scripts del sitio usan `1.0.0`, la misma que declaran sus constantes `VERSION`.
- `level` y `color` quedan en los defaults (`debug` y `auto`): no se oculta ningún mensaje que hoy se vea.

### Regla de niveles

| Nivel | Cuándo |
| --- | --- |
| `error` | La operación falla y no puede continuar: import de ruta, 404, `loadContent`, módulo o librería que no carga, `spa-server` sin build, sin instancia propia o con puerto ajeno, error fatal de arranque. |
| `warn` | Problema recuperable u omitido: contenedor ausente, módulo roto, script inexistente, `actionsNavbar` sin navbar, puerto ocupado, navegador que no se puede abrir. |
| `success` | Operación completada: servidor escuchando, preview disponible, instancia detenida, API montada, DOM renderizado. |
| `info` | Proceso o estado: `navigate ==>`, navegación abortada, ruta lista, rutas del manifiesto, API no montada, instancia no activa, tarjetas renderizadas. |
| `debug` | Detalle de carga: módulo importado, script cargado, script ya cargado, script clásico re-ejecutado. |
| `section` | Separador de una fase: `spa.js cargado`, `ES Module`, `CommonJS (IIFE)`, `tooltips`, `rutas en el manifiesto`, `ruta lista`. |
| `banner` | Arranque del motor vanilla. |

- Los separadores `console.log('\n')` se eliminan: el logger ya formatea.
- Los `section` reciben el texto sin las rayas `-----` manuales; los `banner` también.
- Se conservan emojis, nombres de archivos en el scope y textos de los mensajes.
- Los `console.error` de un fallback recuperado no existen en esta spec; los puertos ocupados son `warn`, no `error`.
- `console.debug` queda en el filtro “Verbose” de DevTools; es el mismo comportamiento que la SPEC 14.

### Inventario actual

| Área | Archivos | `log` | `warn` | `error` | `info` | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `vanilla-spa-core` | 1 | 10 | 12 | 9 | 1 | 32 |
| `spa-server` | 5 | 12 | 1 | 11 | 0 | 24 |
| `src/` motores ESM | 2 | 4 | 2 | 0 | 0 | 6 |
| `src/` demos ESM | 9 | 9 | 27 | 0 | 0 | 36 |
| `src/` demos clásicos | 9 | 45 | 18 | 0 | 0 | 63 |
| `src/scripts/tooltips.js` | 1 | 2 | 1 | 0 | 0 | 3 |
| **Total** | **27** | **82** | **61** | **20** | **1** | **164** |

### Destino

| Área | `error` | `warn` | `success` | `info` | `debug` | `section` | `banner` | `\n` fuera |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `vanilla-spa-core` | 9 | 10 | 0 | 2 | 4 | 2 | 1 | 4 |
| `spa-server` | 11 | 3 | 4 | 2 | 0 | 0 | 0 | 4 |
| `src/` motores ESM | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 4 |
| `src/` demos ESM | 0 | 18 | 0 | 9 | 0 | 9 | 0 | 0 |
| `src/` demos clásicos | 0 | 9 | 9 | 9 | 0 | 9 | 0 | 27 |
| `src/scripts/tooltips.js` | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 2 |
| **Total** | **20** | **40** | **13** | **22** | **4** | **23** | **1** | **41** |

## Plan de implementación

1. Crear la rama `feat/dev-logger-integracion-vanilla-server-src`, esta spec, el plan y el ODD.
2. Crear `global.js`, exportarlo, declarar las dependencias workspace y cargar el puente en los dos bloques de `index.html`; correr `pnpm install`.
3. Verificar el puente solo: `pnpm refresh` deja `app/framework/dev-logger/global.js`; `resolveEngineShell` conserva el tag en los dos motores.
4. Migrar `vanilla-spa-core` con el scope y los niveles de la tabla.
5. Migrar `spa-server` con los niveles de CLI.
6. Migrar los motores y las demos ESM de `src/`.
7. Migrar los scripts clásicos de `src/` con `globalThis.DevLogger`.
8. Actualizar `AGENTS.md` y `README.md`, correr la verificación y cerrar la spec.

## Criterios de aceptación

- [x] Existe `packages/dev-logger/src/global.js` y publica `globalThis.DevLogger` con `createLogger` congelado.
- [x] `packages/dev-logger/package.json` exporta `./global.js` y la copia lo deja en `app/framework/dev-logger/global.js`.
- [x] Los dos bloques `@engine:*` de `index.html` cargan el puente después del import map y antes del entry.
- [x] La raíz, `vanilla-spa-core` y `spa-server` declaran `@antonydevtech/dev-logger` y `pnpm-lock.yaml` lo resuelve.
- [x] `vanilla-spa-core` no tiene `console.*` y usa 9 `error`, 10 `warn`, 2 `info`, 4 `debug`, 2 `section` y 1 `banner`.
- [x] `spa-server` no tiene `console.*` y usa 11 `error`, 3 `warn`, 4 `success`, 2 `info`.
- [x] Los 11 archivos ESM de `src/` no tienen `console.*` y usan los scopes de la tabla.
- [x] Los 10 archivos clásicos de `src/` no tienen `console.*` y usan `globalThis.DevLogger`.
- [x] Se eliminan los 41 separadores `\n` y los `section`/`banner` pierden las rayas manuales.
- [x] `pnpm test` pasa con los 30 tests actuales.
- [x] `pnpm refresh` con cada motor deja `app/` coherente y `pnpm build` deja `dist/app/framework/dev-logger/global.js` y el tag en `dist/index.html`.
- [x] Smoke en jquery y vanilla sin errores nuevos, con los scopes visibles en consola.
- [x] `git diff --check` limpio con `core.whitespace=cr-at-eol`.

## Verificación

| Comando / comprobación | Resultado |
| --- | --- |
| `pnpm test` | 30/30: API 11 + `spa-server` 4 + `spa-build` 2 + `dev-logger` 13 (2026-12-06) |
| `npx -y -p typescript@5.9.2 tsc` sobre `packages/dev-logger` | 0 errores; `createLogger` usa `Partial<DevLoggerOptions>` en la implementación (2026-12-06) |
| `pnpm refresh` + `ls app/framework/dev-logger` | `global.js`, `index.js`, `levels.js`, `renderers.js` (2026-12-06) |
| `resolveEngineShell` + `JSON.parse` del import map | Puente presente y antes del entry en jquery y vanilla (2026-12-06) |
| `SPA_ENGINE=jquery pnpm build` | `dist/app/framework/dev-logger/global.js` y tag en `dist/index.html` (2026-12-06) |
| `pnpm build` (vanilla) | Vanilla en `dist/index.html`, `global.js` y core con logger (2026-12-06) |
| `grep -rn "console\\."` en las cuatro zonas | 0 coincidencias (2026-12-06) |
| Totales de destino | 20 `error`, 40 `warn`, 13 `success`, 22 `info`, 4 `debug`, 23 `section`, 1 `banner`; 41 `\n` fuera (2026-12-06) |
| Smoke jquery (home y `demos/frontend/jquery`) | 0 errores; `site/pages/*-cjs`, `site/pages/*-esm`, `site/scripts/tooltips`, `site/engines/jquery` (2026-12-06) |
| Smoke vanilla (home y `engine/vanilla-spa-core`) | 0 errores; `vanilla-spa-core/spa-loader-content-html`, `site/pages/home-cjs`, `site/pages/home-esm` (2026-12-06) |
| `pnpm preview` sobre `dist/` | 200; `global.js` 200, tag en el shell y smoke con 0 errores (2026-12-06) |
| `git diff --check` con `core.whitespace=cr-at-eol` | Limpio (2026-12-06) |

## Decisiones

- **Sí:** puente global en el shell para los scripts clásicos; no se convierten a módulos.
- **Sí:** el puente se carga en `index.html`, no en cada ruta: una sola carga, orden garantizado y sin duplicar una preocupación del framework en 20+ rutas.
- **Sí:** el puente importa el especificador bare; el swap de la SPEC 16 lo cubre.
- **Sí:** una copia engine-agnóstica existente publica `global.js`; no se reabre `spa-build`.
- **Sí:** scopes `site/...` para el sitio y `paquete/archivo` para los paquetes.
- **Sí:** `createLogger(options = {})` nombra el parámetro y desestructura adentro; el `@param` resuelve a `Partial<DevLoggerOptions>`, la validación de runtime exige `scope` y la declaración pública lo mantiene obligatorio.
- **Sí:** `5.0.0` para los motores, `0.0.0` para `spa-server` y `1.0.0` para el sitio.
- **No:** tocar `spa-loading-effect`, `spa-build`, `api/` ni vendors.
- **No:** configurar el no-op de producción.
- **No:** publicar en npm.
- **No:** cambiar la API del logger.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El puente no carga antes de un clásico y `DevLogger` es `undefined` | Tag en el shell antes del entry; smoke en home con `.cjs.js` y `.esm.js` |
| La SPEC 16 no cubre el puente | Importa el especificador bare; el swap del import map lo alcanza |
| `globalThis.DevLogger` rompe `checkJs` | Cast JSDoc a un objeto con la propiedad opcional |
| El cambio de salida altera el espaciado de la consola | Se eliminan los `\n` deliberadamente; el logger ya formatea |
| `spa-server` usa `%c` en Node | `shouldUseColor('auto')` detecta Node sin `document` ni `self`; verificado en Node 24 |
| El motor vanilla carga scripts jQuery-only de las demos | Es un comportamiento previo; el smoke de vanilla usa home, que no carga `tooltips.js` |
| El logger viaja a `dist/` hasta la SPEC 16 | Riesgo ya registrado en la SPEC 14; `global.js` sigue la misma suerte |

## Qué **no** entra en esta spec

- Migrar `spa-loading-effect`, `spa-build` o `api/`.
- Crear el entrypoint no-op de producción.
- Publicar `@antonydevtech/dev-logger` en npm.
- Convertir los scripts clásicos a módulos o cambiar su modo de carga.
- Tocar vendors minificados o `libs/jquery-ui/`.
- Cambiar el navbar, las rutas o el sitio.
