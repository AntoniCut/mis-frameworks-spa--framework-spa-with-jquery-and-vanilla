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
- [ ] T3 — S2, S3 — inline — helper, tarea de build y tests. Pendiente.
- [ ] T4 — S4 — inline — docs, verificación completa y cierre. Pendiente.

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
