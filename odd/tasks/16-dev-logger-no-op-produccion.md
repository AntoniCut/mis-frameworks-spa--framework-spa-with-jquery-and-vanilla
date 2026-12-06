# ODD — SPEC 16 No-op de producción de `@antonydevtech/dev-logger`

Objetivo, alcance y criterios: `specs/16-dev-logger-no-op-produccion.md` (fuente de verdad, no se copia aquí).
Rama: `feat/dev-logger-no-op-produccion` (desde `main` limpio, `50d7b4e`). Entrega: commits del usuario, uno por checkpoint. Verificación: `pnpm test`, `pnpm build` con jquery y vanilla, `pnpm preview`, smoke en dev y `git diff --check`.

## Specs

- S1 — No-op runtime: `packages/dev-logger/src/index.prod.js` con logger congelado, siete métodos y solo `warn`/`error` con prefijo `[scope]`; sin imports de `levels.js`/`renderers.js`, sin `%c` y tolerante a opciones ausentes.
- S2 — Swap de build: helper `swapDevLoggerEntry()`, tarea `publishDevLoggerNoop` después de `minifyAllJs`, reemplazo de `index.js`, borrado de `index.prod.js`/`levels.js`/`renderers.js` y conservación de `global.js`.
- S3 — Tests: unitarios del no-op y del helper del build; `pnpm test` en verde sin cambiar scripts.
- S4 — Documentación y cierre: `AGENTS.md`, `README.md`, builds de los dos motores, preview, smoke en dev, criterios de la spec y ODD cerrado.

## Tasks

- [x] T1 — S1-S4 — inline — rama, spec, plan y ODD. Rama `feat/dev-logger-no-op-produccion` desde `main` limpio (`50d7b4e`). Creados `specs/16-dev-logger-no-op-produccion.md`, `references/plan/16-dev-logger-no-op-produccion.md` y `odd/tasks/16-dev-logger-no-op-produccion.md`. Sin commit; el usuario revisa.
- [x] T2 — S1 — inline — no-op runtime y su test. Creados `packages/dev-logger/src/index.prod.js` y `packages/dev-logger/test/dev-logger-prod.test.js`; 7 tests nuevos y 20/20 en el paquete. Sin commit; el usuario revisa.
- [x] T3 — S2, S3 — inline — helper, tarea de build y tests. Creados `packages/spa-build/src/dev-logger-prod.js`, su tipo y su test; `publishDevLoggerNoop` corre después de `minifyAllJs`; 5/5 en `spa-build`, 40/40 en `pnpm test` y build vanilla con solo `index.js` + `global.js` en `dist`. Sin commit; el usuario revisa.
- [x] T4 — S4 — inline — docs, verificación completa y cierre. `AGENTS.md` y `README.md` documentan el swap y la señal; `pnpm test` 40/40, builds jquery/vanilla, smoke de preview y dev, spec en `Implementada` y ODD cerrado. Sin commit; el usuario revisa.

## Log

- L1 (2026-12-06, pedido original, verbatim):

```text
Implementa la Spec 16 - No-op de producción: decidir el swap (index.prod.js copiado a un entrypoint estable vs reescribir el import map),	

Spec	Alcance	                                                                                                                Depende de
  
  16	    No-op de producción: decidir el swap (index.prod.js copiado a un entrypoint estable vs reescribir el import map), 
            la señal (NODE_ENV/spa.config), si sobrevive algo (warn/error) y test del build.	                                      14

            OJO: En produccion no quiero logger. solo los console.warn y console.error para saber errores. 
Que no se te olvide detenerte en cada paso para revisar
```

- L2 (2026-12-06, aprobación del diseño, verbatim):

```text
Esta:

Entrypoint estable + señal en la tarea build + prefijo [scope]. Es la combinación que garantiza que producción no ejecute ni envíe el logger, sin depender de una variable de entorno ni de una clave de config que alguien pueda olvidar o desactivar.
```

- L3 (2026-12-06, inicio, verbatim):

```text
adelante
```

- L4 (2026-12-06, decisiones de T1): la SPEC 16 usa entrypoint estable en `dist/`, la tarea `build` como señal (sin `NODE_ENV` ni `spa.config`) y conserva solo `warn`/`error` con prefijo `[scope]`. El no-op no importa `levels.js` ni `renderers.js`; el build borra los tres archivos de desarrollo de `dist/` y conserva `global.js`. `app/` sigue con el logger completo. El import map no se toca. Fuera de alcance: `spa-loading-effect`, `spa-server`, `api/`, vendors y publicación npm. Sin commit; el usuario revisa.

- L5 (2026-12-06, T1 verificado): rama `feat/dev-logger-no-op-produccion` desde `main` limpio (`50d7b4e`). Creados `specs/16-dev-logger-no-op-produccion.md`, `references/plan/16-dev-logger-no-op-produccion.md` y este ODD. `git status` muestra solo esos tres archivos nuevos. Sin commit; el usuario revisa antes de T2.

- L6 (2026-12-06, T2 verificado): no-op runtime. `packages/dev-logger/src/index.prod.js` exporta `createLogger` con logger congelado; `banner`, `section`, `debug`, `info` y `success` son no-op; `warn` y `error` usan `console.warn`/`console.error` con prefijo plano `[scope]` y argumentos crudos; sin imports, sin `%c`, sin `LEVELS` ni renderizadores. Tolera `scope` ausente o no texto, `level: 'silent'` y consolas sin `warn`/`error`. `packages/dev-logger/test/dev-logger-prod.test.js` suma 7 tests; `pnpm --filter @antonydevtech/dev-logger test` da 20/20 (13 existentes + 7 nuevos). `node --check` pasa en los dos archivos. `Risk: none`: entrypoint nuevo, no reemplaza al logger de desarrollo ni cambia la API existente. Sin commit; el usuario revisa antes de T3.

- L7 (2026-12-06, T3 verificado): swap del build. `packages/spa-build/src/dev-logger-prod.js` agrega `swapDevLoggerEntry()`; `packages/spa-build/test/dev-logger-prod.test.js` cubre reemplazo, borrado y ausencia de carpeta (3 tests); `publishDevLoggerNoop` corre después del minificado en `build`. `pnpm --filter @antonydevtech/spa-build test` 5/5; `pnpm test` 40/40 (API 11 + `spa-server` 4 + `spa-build` 5 + `dev-logger` 20). `pnpm build` vanilla termina; `dist/app/framework/dev-logger/` queda con `global.js` e `index.js`; el no-op minificado conserva `warn`/`error`, sin `%c`, banner ni `LEVELS`; `dist/index.html` conserva el import map y `app/` conserva `index.prod.js`, `levels.js` y `renderers.js`. El primer intento falló porque la tarea no era `async`; se corrigió y el build pasó. `Risk: none`: build aditivo, sin cambios en el logger de desarrollo ni en el import map. Commits del usuario: `5fcd674` (T1) y `985ec63` (T2). Sin commit de T3; el usuario revisa antes de T4.

- L8 (2026-12-06, corrección de tipado): `createGulpTasks` recibía `{ projectRoot, config }` como patrón de desestructuración y el `@param ... options` resolvía a `any` en el editor. Se cambió la firma a `(options)` y se desestructura adentro; sin cambio de runtime. `node --check` y `pnpm build` pasan; `dist/app/framework/dev-logger/` sigue con `index.js` y `global.js`. Sin commit; el usuario revisa.

- L9 (2026-12-06, T4 verificado y cierre): documentación y verificación final. `AGENTS.md` y `README.md` documentan el entrypoint estable, la tarea `publishDevLoggerNoop`, la señal en `build` (sin `NODE_ENV` ni `spa.config`) y qué sobrevive en producción. `pnpm test` 40/40 (API 11 + `spa-server` 4 + `spa-build` 5 + `dev-logger` 20). `SPA_ENGINE=jquery pnpm build` y `SPA_ENGINE=vanilla pnpm build` terminan; en ambos, `dist/app/framework/dev-logger/` queda con `global.js` e `index.js`, el no-op minificado conserva `warn`/`error` sin `%c`, banner ni `LEVELS`, y `dist/index.html` mantiene el import map. Smoke de preview en `:8765`: 0 errores; 5 mensajes, de los cuales 2 `log` y 1 `warn` son de `spa-loading-effect` (fuera de alcance) y 2 `warn` son del no-op con `[vanilla-spa-core/spa-loader-content-html]`; no hay banner, `info`, `debug` ni `success` del logger. Smoke de dev en `:9876`: 16 mensajes con scopes, banner, `section`, `success` y `debug`; 0 errores. `git diff --check` limpio. Spec en `Implementada` y criterios marcados. `Risk: none`: no-op de logging verificado en ambos motores, sin cambios en el import map ni en el runtime de desarrollo. Commits del usuario: `5fcd674` (T1), `985ec63` (T2) y `1d5c7a3` (T3). Commit sugerido para este cierre: `docs(dev-logger): document production no-op`. PR sugerida: `feat(dev-logger): publish production no-op`. Sin push ni PR; el usuario decide.
