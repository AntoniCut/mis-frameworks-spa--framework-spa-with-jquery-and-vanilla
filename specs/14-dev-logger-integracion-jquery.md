# SPEC 14 — Integración de `@antonydevtech/dev-logger` en `jquery-spa-core`

> **Estado:** Implementada
> **Depende de:** SPEC 03 (`specs/03-spa-build.md`), SPEC 04 (`specs/04-jquery-spa-core.md`), SPEC 13 (`specs/13-dev-logger.md`)
> **Referencia:** `references/plan/14-dev-logger-integracion-jquery.md`
> **Fecha:** 2026-12-06
> **Objetivo:** Copiar `@antonydevtech/dev-logger` a `app/framework/dev-logger/` desde `spa-build`, resolverlo con el import map y reemplazar los `console.*` escritos a mano de `jquery-spa-core` por loggers con scope y versión por archivo, sin tocar los vendors minificados.

## Por qué existe

La SPEC 13 creó el logger pero nadie lo consume. `jquery-spa-core` sigue con `console.*` repartidos entre `start.js`, el plugin v5 y los loaders de `libs/`: el arranque ESM y el fallback clásico imprimen formatos distintos, con separadores `\n` manuales y sin prefijo de alcance.

Esta spec monta la infraestructura de publicación del logger (config de `spa-build`, copia a `app/`, import map) y la prueba en el paquete jQuery completo. La adopción en `vanilla-spa-core`, `spa-server` y `src/` queda para la SPEC 15, el no-op de producción para la SPEC 16 y la publicación en npm para la SPEC 17.

## Alcance

**Entra:**

- Publicar `@antonydevtech/dev-logger` en `app/framework/dev-logger/` con una tarea `copyFrameworkDevLogger` de `spa-build`.
- Claves `framework.devLogger` y `framework.devLoggerApp` en `spa.config.js` y su plantilla.
- `paths.devLogger` en `build-paths.js`, su tipo en `spa-build-paths.d.js` y la propiedad opcional en `spa-build-config.d.js`.
- Registrar la copia en `buildSources`, en el watcher y en el mapa de tareas devuelto por `create-gulp-tasks.js`.
- Entrada `@antonydevtech/dev-logger` en el import map de los dos bloques `@engine:*` de `index.html`.
- Dependencia `"@antonydevtech/dev-logger": "workspace:*"` en `packages/jquery-spa-core/package.json` y actualización de `pnpm-lock.yaml`.
- Test de `build-paths` para los defaults y los overrides de `devLogger`, con su script y su entrada en el `pnpm test` raíz.
- Piloto de reemplazo: `start.js`, plugin v5, loader ESM de jQuery UI y toda la cadena clásica de `libs/` (96 llamadas en 10 archivos).
- Inventario previo de cada `console.*` y su nivel destino, con scope y versión por archivo.
- Documentar el runtime, la copia y el import map en `AGENTS.md` y `README.md`.
- Aclarar en `AGENTS.md` que la regla de `libs/` aplica a vendors minificados; los loaders escritos a mano son fuente.

**Fuera de alcance:**

- Reemplazar los `console.*` de `vanilla-spa-core`, `spa-server`, `spa-build`, `spa-loading-effect`, `api/` y `src/` (SPEC 15). `spa-build` solo se toca para la infraestructura de copia y rutas.
- El no-op de producción `index.prod.js` y la señal de entorno (SPEC 16).
- Publicar el paquete en npm, `private`, `files`, `publishConfig` y README del paquete (SPEC 17).
- Cambiar la API, los niveles o los renderizadores de `dev-logger`.
- Vendors minificados (`*.min.js`, `libs/jquery-ui/`): no se reformatean ni se comentan.
- Cambiar el texto de los mensajes más allá de quitar separadores `\n` y las rayas manuales de los `section`.
- Migrar el logger a un singleton o a inyección por opciones.

## Contrato

### Infraestructura

| Pieza | Valor |
| --- | --- |
| `spa.config.js` → `framework.devLogger` | `packages/dev-logger/src` |
| `spa.config.js` → `framework.devLoggerApp` | `app/framework/dev-logger` |
| `paths.devLogger.root` | `packages/dev-logger/src` |
| `paths.devLogger.appDir` | `app/framework/dev-logger` |
| `paths.devLogger.publish` | `packages/dev-logger/src/**/*` |
| Tarea de copia | `copyFrameworkDevLogger` |
| Import map | `"@antonydevtech/dev-logger": "./app/framework/dev-logger/index.js"` |
| Dependencia del core | `"@antonydevtech/dev-logger": "workspace:*"` |

- La copia vive en `buildSources`, no en `copyEngineFramework`: el logger es común a los dos motores y la SPEC 15 no reabre la infra.
- El import map se agrega a los bloques `@engine:jquery` y `@engine:vanilla`. En jQuery ya se consume; en vanilla queda listo para la SPEC 15.
- `minifyAllJs` toma el JavaScript de `app/` y lo minifica a `dist/`, así que el logger también llega a `dist/` hasta que la SPEC 16 ponga el no-op.

### Uso por archivo

Cada archivo crea su logger en el ámbito del módulo, después de los imports:

```js
import { createLogger } from '@antonydevtech/dev-logger';

const log = createLogger({
    scope: 'jquery-spa-core/start',
    version: '5.0.0',
});
```

| Archivo | `scope` |
| --- | --- |
| `src/start.js` | `jquery-spa-core/start` |
| `src/plugins/spa-with-method-load-from-jquery/v5/jquery.spa-with-method-load-from-jquery.js` | `jquery-spa-core/plugin-v5` |
| `src/libs/jquery-module/loader/load-jquery-ui-by-import.js` | `jquery-spa-core/jquery-ui-loader` |
| `src/libs/jquery/loaders/fallback-jquery-jquery-ui.js` | `jquery-spa-core/fallback` |
| `src/libs/jquery/core/scripts/load-jquery-by-cdn.js` | `jquery-spa-core/load-jquery-by-cdn` |
| `src/libs/jquery/core/scripts/load-jquery-by-local.js` | `jquery-spa-core/load-jquery-by-local` |
| `src/libs/jquery/core/scripts/load-jquery-by-cdn-local.js` | `jquery-spa-core/load-jquery-by-cdn-local` |
| `src/libs/jquery/ui/scripts/load-jquery-ui-by-local.js` | `jquery-spa-core/load-jquery-ui-by-local` |
| `src/libs/jquery/ui/scripts/load-jquery-ui-by-cdn.js` | `jquery-spa-core/load-jquery-ui-by-cdn` |
| `src/libs/jquery/ui/scripts/load-jquery-ui-by-cdn-local.js` | `jquery-spa-core/load-jquery-ui-by-cdn-local` |

- `version: '5.0.0'` en los diez archivos. Es la versión del plugin/core que declara el paquete; la SPEC 17 la unifica con `package.json`.
- `level` y `color` quedan en los defaults (`debug` y `auto`): no se oculta ningún mensaje que hoy se vea.
- Los argumentos se pasan crudos, como hoy: objetos, errores y segundo/tercer argumento conservan la referencia.

### Regla de niveles

| Nivel | Cuándo |
| --- | --- |
| `error` | La operación falla y no puede continuar: import de ruta, 404, `loadContent`, módulo o librería que no carga. |
| `warn` | Problema recuperable u omitido: entrada incompleta, contenedor ausente, módulo desconocido, script inexistente, fallback CDN→local. |
| `success` | Operación completada: jQuery o jQuery UI cargados, módulos precargados, theme cambiado. |
| `info` | Proceso o estado: versión cargada, ruta de themes, `navigate ==>`, navegación obsoleta, inicio de una carga. |
| `debug` | Detalle de carga: módulo o script cargado. |
| `section` | Separador de una fase: “Iniciando Fallback…” y “Pre-cargando jQuery UI…”. |
| `banner` | Arranque del plugin v5. |

- Los `console.error` que hoy anuncian un fallback recuperado (“CDN falló, cargo local”, “no se definió CDN”) bajan a `warn`: no son fallos, son degradación controlada.
- Los `console.warn` de confirmación suben a `success`.
- Los `console.log('\n')` se eliminan: el logger ya formatea. Los `section` reciben el texto sin las rayas `-----` manuales.
- Se conservan emojis, nombres de funciones y texto de los mensajes.

### Inventario actual

| Archivo | `log` | `warn` | `error` | `info` | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| `start.js` | 14 | 3 | 3 | 0 | 20 |
| plugin v5 | 22 | 13 | 14 | 1 | 50 |
| `load-jquery-ui-by-import.js` | 6 | 3 | 0 | 0 | 9 |
| `fallback-jquery-jquery-ui.js` | 2 | 2 | 0 | 0 | 4 |
| `load-jquery-by-cdn.js` | 0 | 2 | 1 | 0 | 3 |
| `load-jquery-by-local.js` | 0 | 1 | 1 | 0 | 2 |
| `load-jquery-by-cdn-local.js` | 0 | 1 | 1 | 0 | 2 |
| `load-jquery-ui-by-local.js` | 0 | 1 | 0 | 0 | 1 |
| `load-jquery-ui-by-cdn.js` | 0 | 1 | 1 | 0 | 2 |
| `load-jquery-ui-by-cdn-local.js` | 1 | 1 | 1 | 0 | 3 |
| **Total** | **45** | **28** | **22** | **1** | **96** |

### Destino

| Archivo | `error` | `warn` | `success` | `info` | `debug` | `section` | `banner` | `\n` fuera |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `start.js` | 3 | 0 | 3 | 2 | 0 | 0 | 0 | 12 |
| plugin v5 | 14 | 11 | 1 | 3 | 2 | 0 | 1 | 18 |
| `load-jquery-ui-by-import.js` | 0 | 1 | 1 | 0 | 2 | 1 | 0 | 4 |
| `fallback-jquery-jquery-ui.js` | 0 | 0 | 1 | 0 | 0 | 1 | 0 | 2 |
| `load-jquery-by-cdn.js` | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 0 |
| `load-jquery-by-local.js` | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `load-jquery-by-cdn-local.js` | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| `load-jquery-ui-by-local.js` | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `load-jquery-ui-by-cdn.js` | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| `load-jquery-ui-by-cdn-local.js` | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 1 |
| **Total** | **18** | **16** | **11** | **7** | **4** | **2** | **1** | **37** |

### Banner del plugin

`log.banner('cargado!!! ✅ ✅ ✅')` con `scope: 'jquery-spa-core/plugin-v5'` y `version: '5.0.0'` reemplaza el bloque `%c` de tres `console.log`. La franja usa el mismo estilo del logger. El texto pierde el nombre del archivo y la palabra “plugin”, que ahora viven en el scope.

## Plan de implementación

1. Crear la rama `feat/dev-logger-integracion-jquery` desde `main`, esta spec, el plan y el ODD.
2. Agregar las claves `devLogger` / `devLoggerApp`, `paths.devLogger`, los tipos y el test de `build-paths`; registrar el test en `pnpm test`.
3. Crear `copyFrameworkDevLogger` y sumarla a `buildSources`, al watcher y al mapa de tareas.
4. Agregar la entrada del import map a los dos bloques de `index.html` y la dependencia workspace al core; correr `pnpm install`.
5. Verificar la infra sola: `pnpm refresh` deja `app/framework/dev-logger/` con `index.js`, `levels.js` y `renderers.js`.
6. Reemplazar los `console.*` de `start.js` y del plugin v5 según el inventario.
7. Reemplazar los `console.*` del loader ESM y de la cadena clásica de `libs/`; no tocar vendors.
8. Actualizar `AGENTS.md` y `README.md`, correr la verificación y cerrar la spec.

## Criterios de aceptación

- [x] `pnpm refresh` con `SPA_ENGINE=jquery` copia `packages/dev-logger/src` a `app/framework/dev-logger/` con `index.js`, `levels.js` y `renderers.js`.
- [x] `pnpm build` deja `dist/app/framework/dev-logger/` presente (hasta que la SPEC 16 ponga el no-op).
- [x] El `index.html` servido y el `dist/index.html` incluyen `@antonydevtech/dev-logger` en el import map del motor elegido.
- [x] `packages/jquery-spa-core/package.json` declara la dependencia workspace y `pnpm-lock.yaml` la resuelve.
- [x] `paths.devLogger` usa `packages/dev-logger/src` y `app/framework/dev-logger` por defecto y acepta overrides.
- [x] Los diez archivos del piloto no tienen `console.*`; los vendors minificados quedan intactos.
- [x] El reemplazo respeta 18 `error`, 16 `warn`, 11 `success`, 7 `info`, 4 `debug`, 2 `section` y 1 `banner`, y elimina 37 separadores `\n`.
- [x] El banner del plugin muestra scope, `versión 5.0.0` y el mensaje.
- [x] `pnpm test` pasa con los 28 tests actuales más los 2 de `spa-build` (30/30).
- [x] Smoke en navegador: arranque, navegación, 404, theme y precarga de jQuery UI sin errores nuevos.
- [x] `git diff --check` limpio con `core.whitespace=cr-at-eol`.

## Verificación

| Comando / comprobación | Resultado |
| --- | --- |
| `pnpm --filter @antonydevtech/spa-build test` | 2/2 (2026-12-06) |
| `pnpm test` | 30/30 (2026-12-06) |
| `pnpm refresh` + `ls app/framework/dev-logger` | 3 archivos (2026-12-06) |
| `pnpm build` + `ls dist/app/framework/dev-logger` | 3 archivos minificados (2026-12-06) |
| `resolveEngineShell` + `JSON.parse` del import map | `@antonydevtech/dev-logger` en jquery y vanilla (2026-12-06) |
| `grep -rn "console\\." <diez archivos>` | 0 coincidencias; vendors sin cambios (2026-12-06) |
| Smoke en navegador | 0 errores; 404, theme y precarga OK (2026-12-06) |
| `pnpm preview` sobre `dist/` | 0 errores; banner y logs con scope (2026-12-06) |

## Decisiones

- **Sí:** una sola copia engine-agnóstica en `buildSources`; el logger no depende del motor.
- **Sí:** import map en los dos bloques de `index.html`; la SPEC 15 no reabre la infra.
- **Sí:** scope y versión declarados por archivo, sin singleton ni inyección por opciones.
- **Sí:** mapeo semántico de niveles; los fallbacks recuperados son `warn`, no `error`.
- **Sí:** conservar emojis y textos; quitar solo separadores y rayas manuales.
- **Sí:** integrar los loaders escritos a mano de `libs/` y aclarar la regla en `AGENTS.md`.
- **Sí:** test de `build-paths` y dependencia workspace en el core.
- **No:** tocar `vanilla-spa-core`, `spa-server` ni `src/` en esta spec.
- **No:** configurar el no-op de producción.
- **No:** publicar en npm.
- **No:** cambiar la API del logger.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El logger viaja a `dist/` hasta que exista el no-op | La SPEC 16 lo reemplaza; el paquete pesa tres archivos y no tiene dependencias |
| La regla de `libs/` de `AGENTS.md` se contradice | Se aclara en la misma spec: vendors minificados no se tocan; los loaders son fuente |
| El import map falta en algún shell servido | La copia y el map van en el mismo commit; la verificación mira `app/` y `dist/` |
| Cambiar niveles altera lo que ve un consumidor con `level` | Todos los loggers usan el default `debug`; no se oculta nada |
| Los separadores `\n` eliminados cambian el espaciado de la consola | Cambio visual aceptado; el logger ya formatea |
| `checkJs` no se puede correr (TypeScript no está instalado) | Los tipos del logger ya existen en `types/dev-logger-package.d.ts`; se revisa en el editor |
| La dependencia workspace apunta a un paquete `private` | Correcto hasta la SPEC 17; el lockfile la resuelve |

## Qué **no** entra en esta spec

- Reemplazar los `console.*` de `vanilla-spa-core`, `spa-server`, `spa-build`, `spa-loading-effect`, `api/` o `src/`.
- Crear el entrypoint no-op de producción.
- Publicar `@antonydevtech/dev-logger` en npm.
- Tocar vendors minificados o `libs/jquery-ui/`.
- Cambiar el navbar, las rutas o el sitio.
