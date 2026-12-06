# ODD — SPEC 14 Integración de `@antonydevtech/dev-logger` en `jquery-spa-core`

Objetivo, alcance y criterios: `specs/14-dev-logger-integracion-jquery.md` (fuente de verdad, no se copia aquí).
Rama: `feat/dev-logger-integracion-jquery` (desde `main` limpio, `10e3f02`). Entrega: commits del usuario, uno por checkpoint. Verificación: `pnpm --filter @antonydevtech/spa-build test`, `pnpm test`, `pnpm refresh`, `pnpm build`, greps y smoke en navegador.

## Specs

- S1 — Infraestructura: claves `devLogger`/`devLoggerApp`, `paths.devLogger`, tipos, test de `build-paths`, `copyFrameworkDevLogger`, watcher, import map en los dos motores y dependencia workspace del core.
- S2 — Contrato de logging: `createLogger` por archivo con scope `jquery-spa-core/<archivo>` y `version: '5.0.0'`; `level` y `color` por defecto; argumentos crudos.
- S3 — Piloto núcleo: reemplazo de las 20 llamadas de `start.js` y las 50 del plugin v5; banner del plugin con `log.banner`.
- S4 — Piloto loaders: reemplazo de las 26 llamadas del loader ESM y de la cadena clásica de `libs/`; vendors minificados intactos; regla de `libs/` aclarada en `AGENTS.md`.
- S5 — Documentación y cierre: `AGENTS.md`, `README.md`, spec y ODD; verificación de `app/`, `dist/`, greps, tests y smoke.

## Tasks

- [x] T1 — S1-S5 — inline — rama, spec, plan y ODD. Rama `feat/dev-logger-integracion-jquery` desde `main` limpio (`10e3f02`). Creados `specs/14-dev-logger-integracion-jquery.md`, `references/plan/14-dev-logger-integracion-jquery.md` y `odd/tasks/14-dev-logger-integracion-jquery.md`. Sin commit; el usuario revisa.
- [x] T2 — S1 — inline — config, paths y tipos. `spa.config.js` y `.example` con `devLogger`/`devLoggerApp`; `build-paths.js` con `devLogger`; tipos de config y paths; `test/build-paths.test.js` con defaults y overrides; script `test` y filtro en el `pnpm test` raíz. Sin commit; el usuario revisa.
- [x] T3 — S1 — inline — copia e import map. `copyFrameworkDevLogger` en `create-gulp-tasks.js`, sumada a `buildSources`, `watchers` y el mapa de tareas; entrada en los dos bloques de `index.html`; dependencia workspace en `packages/jquery-spa-core/package.json`; `pnpm install`. Verificado con `pnpm refresh` y `pnpm build`. Sin commit; el usuario revisa.
- [x] T4 — S2, S3 — inline — núcleo. Reemplazo de `start.js` y del plugin v5 con los scopes y niveles del inventario; banner del plugin. Sin commit; el usuario revisa.
- [x] T5 — S2, S4 — inline — loaders. Reemplazo del loader ESM y de la cadena clásica; vendors intactos. Sin commit; el usuario revisa.
- [x] T6 — S5 — inline — docs y cierre. `AGENTS.md`, `README.md`, criterios marcados, verificación completa y ODD cerrado. Sin commit; el usuario revisa.

## Log

- L1 (2026-12-06, pedido original, verbatim):

```text
Spec 14
```

- L2 (2026-12-06, alcance de la spec, verbatim):

```text
Estas son las 4 specs que hay que hacer:

Spec	Alcance	                                                                                                                Depende de

  14	    Infra de integración + piloto jquery-spa-core: copia a app/framework/dev-logger/ con spa-build, 
            import map, scope/version por archivo, reemplazo en plugin/core. 
            Inventario previo de console.* y a qué nivel va cada uno.	                                                               —

  15	    Adopción del mismo patrón en vanilla-spa-core, spa-server y src/. Sin reabrir la infra.	                                  14

  16	    No-op de producción: decidir el swap (index.prod.js copiado a un entrypoint estable vs reescribir el import map), 
            la señal (NODE_ENV/spa.config), si sobrevive algo (warn/error) y test del build.	                                      14

  17	    Publicación en npm: private, files, publishConfig, repository, README, 
            versión y qué entrypoint se publica; pnpm pack + dry-run.	                                                             14-16
```

- L3 (2026-12-06, alcance en `libs/`, verbatim):

```text
El paso 1. todos los console.* son sustituidos por el dev-logger. los vendor de jquery UI son de la libreria de jquery UI. Ahi no tocar
```

- L4 (2026-12-06, aprobación, verbatim):

```text
Dale
```

- L5 (2026-12-06, decisiones de T1): la SPEC 14 cubre la infraestructura más el piloto completo de `jquery-spa-core`; la SPEC 15 adopta vanilla, `spa-server` y `src/` sin reabrir la infra; la 16 define el no-op y la 17 publica. La copia es engine-agnóstica en `buildSources` y el import map se agrega a los dos bloques de `index.html` para que la 15 no toque `index.html`. Cada archivo declara su logger con `scope: 'jquery-spa-core/<archivo>'` y `version: '5.0.0'`; `level` y `color` quedan por defecto. Los `console.error` de fallback recuperado bajan a `warn`; los `console.warn` de confirmación suben a `success`; los `console.log('\n')` se eliminan. Los loaders escritos a mano de `libs/` entran; los vendors minificados y `libs/jquery-ui/` no. Se agrega test de `build-paths` y dependencia workspace del core. Sin commit; el usuario revisa.
- L6 (2026-12-06, T2 verificado): infraestructura de configuración y rutas. `spa.config.js` y `spa.config.js.example` suman `framework.devLogger` y `framework.devLoggerApp`; `build-paths.js` resuelve `devLogger` con defaults `packages/dev-logger/src` y `app/framework/dev-logger` y publica `packages/dev-logger/src/**/*`; `spa-build-config.d.js` y `spa-build-paths.d.js` tipan las claves y el bloque. `packages/spa-build/test/build-paths.test.js` cubre defaults y overrides (2/2). `packages/spa-build/package.json` estrena script `test` y el `pnpm test` raíz suma el filtro. `pnpm test` 30/30 (API 11 + `spa-server` 4 + `spa-build` 2 + `dev-logger` 13). Smoke `node --input-type=module` con el `spa.config.js` real devuelve `{"root":"packages/dev-logger/src","appDir":"app/framework/dev-logger","publish":"packages/dev-logger/src/**/*"}`. `git diff --check` limpio con `core.whitespace=cr-at-eol`. `Risk: none`: config aditiva, sin cambio de comportamiento, sin datos, seguridad, contratos ni concurrencia; cubierta por 2 tests. Sin commit; el usuario revisa.

- L7 (2026-12-06, T3 verificado): copia e import map. `create-gulp-tasks.js` define `copyFrameworkDevLogger` y la suma a `buildSources`, al watcher y al mapa de tareas; `pnpm refresh` deja `app/framework/dev-logger/` con `index.js`, `levels.js` y `renderers.js`. `index.html` resuelve `@antonydevtech/dev-logger` en los bloques jquery y vanilla; `resolveEngineShell` + `JSON.parse` confirman el valor `./app/framework/dev-logger/index.js` en ambos. `packages/jquery-spa-core/package.json` declara `@antonydevtech/dev-logger: workspace:*`; `pnpm-lock.yaml` registra el importer `packages/jquery-spa-core` con el link. `pnpm build` deja `dist/app/framework/dev-logger/` con los tres archivos minificados y `dist/index.html` conserva la entrada. `pnpm test` 30/30. `git diff --check` limpio con `core.whitespace=cr-at-eol`. `Risk: none`: copia y map aditivos, sin quitar ni cambiar artefactos existentes; la presencia en `dist/` es deliberada hasta la SPEC 16. Sin commit; el usuario revisa.

- L8 (2026-12-06, T4 verificado): núcleo migrado. `start.js` crea `createLogger({ scope: 'jquery-spa-core/start', version: '5.0.0' })` y reemplaza 3 `success`, 2 `info` y 3 `error`; elimina los 12 separadores `\n` y los dos bloques comentados `//console.clear()`. El plugin v5 crea `createLogger({ scope: 'jquery-spa-core/plugin-v5', version: '5.0.0' })` y reemplaza 1 `banner`, 2 `debug`, 3 `info`, 1 `success`, 11 `warn` y 14 `error`; elimina sus 18 separadores. Ambos archivos quedan con 0 `console.*` y `node --check` pasa. `pnpm refresh` copia los cambios a `app/framework/jquery-spa-core/`. Smoke con el dev server ya levantado y Playwright: 0 errores; el banner muestra `[jquery-spa-core/plugin-v5] - versión 5.0.0`; los logs de `start` salen con `[jquery-spa-core/start]`; la navegación a `demos/frontend/jquery` emite `navigate ==>` y el path de themes con scope. Los `console.*` de `spa-loading-effect`, `src/engines/jquery/spa.js` y los scripts de demo siguen crudos: son SPEC 15. `Risk: none`: cambio de logging sin efecto funcional; el smoke de arranque y navegación no muestra errores. Sin commit; el usuario revisa.
- L9 (2026-12-06, corrección de tipado): el editor marcaba `renderers.js:186` porque `resolveConsoleMethod` anotaba `@param {Console}` y `renderLog` le pasa `context.console`, que es `DevLoggerConsole`. `Console` exige la interfaz completa del navegador y `DevLoggerConsole` es la interfaz mínima del paquete. Se cambió la anotación a `@param {DevLoggerConsole}`; sin cambio de runtime ni de API. `pnpm refresh` copia la corrección a `app/framework/dev-logger/renderers.js`; `pnpm test` 30/30. `Risk: none`: solo JSDoc.

- L10 (2026-12-06, T5 verificado): loaders migrados. Ocho archivos y 26 llamadas: el loader ESM de jQuery UI queda con 2 `debug`, 1 `warn`, 1 `section` y 1 `success`; el fallback con 1 `section` y 1 `success`; `load-jquery-by-cdn` con 1 `info`, 1 `success` y 1 `warn`; `load-jquery-by-local` con 1 `success` y 1 `error`; `load-jquery-by-cdn-local` con 1 `success` y 1 `warn`; `load-jquery-ui-by-local` con 1 `success`; `load-jquery-ui-by-cdn` con 1 `success` y 1 `warn`; `load-jquery-ui-by-cdn-local` con 1 `info` y 1 `warn`. Se eliminan los 7 separadores `\n`. Los diez archivos del piloto quedan con 0 `console.*`, `node --check` pasa en los ocho y los vendors minificados no se tocaron. `pnpm refresh` copia los cambios a `app/framework/jquery-spa-core/`. Smoke en navegador: `[jquery-spa-core/jquery-ui-loader]` emite el `section` de precarga, los `debug` de módulos y el `success` final; 0 errores. `console.debug` queda en el filtro "Verbose" de DevTools, por eso no se ve con el filtro por defecto. La cadena clásica no la ejecuta el demo (`isJQueryModule: true`); se verificó por sintaxis y lectura, y comparte el mismo import map. `Risk: none`: logging sin cambio de flujo; el smoke ESM carga jQuery UI y navega sin errores. Sin commit; el usuario revisa.

- L11 (2026-12-06, T6 verificado y cierre): documentación y smoke final. `AGENTS.md` documenta el runtime `app/framework/dev-logger/`, la tarea `copyFrameworkDevLogger`, la entrada del import map en ambos motores, la regla de `libs/` (loaders escritos a mano; vendors minificados y `libs/jquery-ui/` intactos) y el `pnpm test` con `spa-build`. `README.md` suma `dev-logger` al paquete, al árbol, a los dos import maps y a la tabla de comandos. Smoke completo en dev: la ruta inexistente renderiza `404 | Not Found` sin errores; el cambio de theme a `ui-darkness` emite `Theme changed to: ui-darkness` con `success`; la precarga de jQuery UI emite `section`, `debug` y `success` con scope; 0 errores. `pnpm build` deja `dist/app/framework/dev-logger/` y el loader ESM sin `console.*`; `pnpm preview` sobre `dist/` arranca con 0 errores y el banner con scope. `pnpm test` 30/30; `git diff --check` limpio con `core.whitespace=cr-at-eol`. Commits del usuario: `b05e903`, `6f8205d`, `5de9732`, `0ec5eda`, `1f112fb`; falta el commit de este cierre. `Risk: none`: cambios aditivos de logging, copia y documentación, verificados en dev y en el build; el logger sigue viajando a `dist/` hasta la SPEC 16, riesgo ya registrado. Cierra la feature.
