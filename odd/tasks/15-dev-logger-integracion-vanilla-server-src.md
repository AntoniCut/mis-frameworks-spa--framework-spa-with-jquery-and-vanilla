# ODD — SPEC 15 Adopción de `@antonydevtech/dev-logger` en `vanilla-spa-core`, `spa-server` y `src/`

Objetivo, alcance y criterios: `specs/15-dev-logger-integracion-vanilla-server-src.md` (fuente de verdad, no se copia aquí).
Rama: `feat/dev-logger-integracion-vanilla-server-src` (desde `main` limpio, `efcc1f2`). Entrega: commits del usuario, uno por checkpoint. Verificación: `pnpm test`, `pnpm refresh`, `pnpm build`, greps y smoke en navegador con jquery y vanilla.

## Specs

- S1 — Puente global: `packages/dev-logger/src/global.js`, export `./global.js`, tag en los dos bloques `@engine:*` de `index.html` y dependencias workspace en raíz, `vanilla-spa-core` y `spa-server`.
- S2 — Contrato de logging: `createLogger` por archivo con los scopes y versiones de la tabla; `level` y `color` por defecto; argumentos crudos; `globalThis.DevLogger` para clásicos.
- S3 — `vanilla-spa-core`: 32 llamadas migradas con 9 `error`, 10 `warn`, 2 `info`, 4 `debug`, 2 `section` y 1 `banner`; 4 separadores `\n` fuera.
- S4 — `spa-server`: 24 llamadas migradas con 11 `error`, 3 `warn`, 4 `success` y 2 `info`; 4 separadores `\n` fuera.
- S5 — `src/` ESM: 42 llamadas en los dos motores y los nueve `.esm.js`; 4 separadores `\n` fuera y 11 `section` en motores/demos.
- S6 — `src/` clásico: 66 llamadas en `tooltips.js` y los nueve `.cjs.js` con `globalThis.DevLogger`; 29 separadores `\n` fuera.
- S7 — Documentación y cierre: `AGENTS.md`, `README.md`, criterios marcados, verificación completa y ODD cerrado.

## Tasks

- [x] T1 — S1-S7 — inline — rama, spec, plan y ODD.
- [x] T2 — S1 — inline — puente global, export, dependencias y shell.
- [x] T3 — S3 — inline — migración de `vanilla-spa-core`.
- [x] T4 — S4 — inline — migración de `spa-server`.
- [x] T5 — S5 — inline — migración de `src/` ESM.
- [x] T6 — S6 — inline — migración de `src/` clásico.
- [x] T7 — S7 — inline — docs y verificación.
- [x] T8 — S7 — inline — cierre de spec y ODD.

## Log

- L1 (2026-12-06, pedido original, verbatim):

```text
Implementa la Spec 15 - Adopción del mismo patrón en vanilla-spa-core, spa-server y src/. Sin reabrir la infra.

Spec	Alcance	                                                                                                                Depende de

  15	    Adopción del mismo patrón en vanilla-spa-core, spa-server y src/. Sin reabrir la infra.	                                  14
```

- L2 (2026-12-06, decisión sobre los clásicos, verbatim):

```text
Se podria definir tambien en global dentro del index.html o en cada ruta en la entrada de scripts y se colocaria el primero de los scripts.
Este framework carga script tanto en clasico compo en modulos. sobre todo en las demos.
Baraja esta opcion
```

- L3 (2026-12-06, estado del entorno, verbatim):

```text
Asi es como lo tengo en el .env tengo jquery y en el spa.config.js tengo vanilla.
Cargaria jquery. Quiero cargar el motor de vanilla para ver los log del plugin SPA en la consola del navegador
```

- L4 (2026-12-06, aprobación, verbatim):

```text
Ya estoy en vanilla. Dale
```

- L5 (2026-12-06, decisiones de T1): la SPEC 15 adopta `vanilla-spa-core`, `spa-server` y los 108 `console.*` de `src/` (42 ESM y 66 clásicos) sin reabrir la copia, el import map ni `spa.config.js`. Para los clásicos se agrega `packages/dev-logger/src/global.js`, que publica `globalThis.DevLogger` con `createLogger` congelado; se carga en `index.html` dentro de cada bloque `@engine:*`, después del import map y antes del entry, no en cada ruta: el shell garantiza orden y una sola carga y evita duplicar la preocupación en 20+ rutas. El puente importa el especificador bare para que el swap de la SPEC 16 lo cubra. Scopes `paquete/archivo` y `site/...`; versiones `5.0.0` motores, `0.0.0` `spa-server`, `1.0.0` sitio. Se eliminan 41 `\n`; los `section`/`banner` pierden las rayas manuales. `spa-loading-effect`, `spa-build`, `api/` y vendors quedan fuera. Sin commit; el usuario revisa.

- L6 (2026-12-06, T1 verificado): rama `feat/dev-logger-integracion-vanilla-server-src` desde `main` limpio (`efcc1f2`). Creados `specs/15-dev-logger-integracion-vanilla-server-src.md`, `references/plan/15-dev-logger-integracion-vanilla-server-src.md` y este ODD. Sin commit; el usuario revisa.

- L7 (2026-12-06, T2 verificado): puente global y dependencias. `packages/dev-logger/src/global.js` publica `globalThis.DevLogger` con `createLogger` congelado; `packages/dev-logger/package.json` exporta `./global.js`; la raíz, `packages/vanilla-spa-core/package.json` y `packages/spa-server/package.json` declaran `@antonydevtech/dev-logger: workspace:*`; `pnpm install` actualiza el lockfile. `index.html` carga el puente en los dos bloques `@engine:*` después del import map y antes del entry. `pnpm refresh` deja `app/framework/dev-logger/` con `global.js`, `index.js`, `levels.js` y `renderers.js`. `resolveEngineShell` confirma el puente antes del entry y el bloque del otro motor eliminado en jquery y vanilla. `Risk: none`: tag aditivo, sin cambio de flujo; el import map no cambia. Sin commit; el usuario revisa.

- L8 (2026-12-06, T3 verificado): `vanilla-spa-core` migrado. `spa-loader-content-html.js` crea `createLogger({ scope: 'vanilla-spa-core/spa-loader-content-html', version: '5.0.0' })` y queda con 0 `console.*`: 9 `error`, 10 `warn`, 2 `info`, 4 `debug`, 2 `section` y 1 `banner`; se eliminan 4 separadores `\n`. `node --check` pasa y `pnpm refresh` copia el cambio a `app/framework/vanilla-spa-core/`. Smoke vanilla con Playwright: banner `----- vanilla-spa-core/spa-loader-content-html - versión 5.0.0 - cargado -----`, `rutas en el manifiesto: 15`, `navigate ==>` y `ruta lista` con scope; 0 errores. `Risk: none`: logging sin cambio de flujo. Sin commit; el usuario revisa.

- L9 (2026-12-06, T4 verificado): `spa-server` migrado. Cinco archivos quedan con 0 `console.*`: 11 `error`, 3 `warn`, 4 `success` y 2 `info`; se eliminan 4 separadores `\n`. `node --check` pasa en los cinco. El dev server arranca con `[spa-server/dev-server] API del proyecto montada ...` y `Servidor de desarrollo Express escuchando ...`; el preview con `[spa-server/preview-server] Preview disponible ...`; `pnpm stop:dev` y `pnpm stop:preview` emiten `[spa-server/stop-server-helpers] ... detenida`. `Risk: none`: logging de CLI; arranque y cierre verificados. Sin commit; el usuario revisa.

- L10 (2026-12-06, T5 verificado): motores y demos ESM de `src/` migrados. Los dos `src/engines/*/spa.js` y los nueve `.esm.js` quedan con 0 `console.*`: 6 llamadas en los motores (2 `section`, 4 `\n` fuera) y 36 en las demos (9 `section`, 9 `info`, 18 `warn`); `node --check` pasa. Smoke jquery y vanilla: `site/engines/jquery`, `site/engines/vanilla`, `site/pages/home-cjs`, `site/pages/home-esm` y `site/pages/stack/jquery-page-*` con scope; 0 errores. `Risk: none`: logging sin cambio de flujo. Sin commit; el usuario revisa.

- L11 (2026-12-06, T6 verificado): scripts clásicos de `src/` migrados con el puente global. Los nueve `.cjs.js` y `tooltips.js` quedan con 0 `console.*`: 9 `section`, 9 `success`, 9 `info`, 9 `warn` y 27 `\n` fuera en las demos; `tooltips.js` con 1 `section` y 2 `\n` fuera. `node --check` pasa en los diez. Smoke jquery en `demos/frontend/jquery`: `[site/scripts/tooltips]`, `[site/pages/stack/jquery-page-cjs]` y `[site/pages/stack/jquery-page-esm]`; 0 errores. `Risk: none`: los clásicos usan `globalThis.DevLogger` y mantienen su modo de carga. Sin commit; el usuario revisa.

- L12 (2026-12-06, T7 y T8 verificados y cierre): documentación y verificación final. `AGENTS.md` y `README.md` documentan el puente, el orden en el shell y el uso desde clásicos. `pnpm test` 30/30 (API 11 + `spa-server` 4 + `spa-build` 2 + `dev-logger` 13). `SPA_ENGINE=jquery pnpm build` y `pnpm build` (vanilla) terminan con `dist/app/framework/dev-logger/global.js` y el tag del puente en `dist/index.html`. `pnpm preview` responde 200, sirve `global.js` y el smoke sobre `dist/` da 0 errores. Totales: 20 `error`, 40 `warn`, 13 `success`, 22 `info`, 4 `debug`, 23 `section`, 1 `banner`; 41 `\n` fuera; 0 `console.*` en las cuatro zonas. Smoke jquery (home y `demos/frontend/jquery`) y vanilla (home y `engine/vanilla-spa-core`): 0 errores; `spa-loading-effect` conserva sus 7 `console.*` crudos, fuera de alcance. `git diff --check` limpio con `core.whitespace=cr-at-eol`. El servidor de desarrollo queda en vanilla en `:9876`. `Risk: none`: logging, puente y docs; builds, preview y dos motores verificados. Cierra la feature. Commits pendientes del usuario.

- L13 (2026-12-06, corrección de tipado): el editor marcaba `packages/dev-logger/src/index.js` porque el parámetro de `createLogger` estaba tipado como `DevLoggerOptions` y el default `{}` no satisface `scope` obligatorio: `TS2741 Property 'scope' is missing in type '{}'`. Se cambió el JSDoc a `Partial<DevLoggerOptions>`; la validación de runtime sigue exigiendo `scope` y la declaración pública `createLogger(options: DevLoggerOptions)` lo mantiene obligatorio para los consumidores. `npx -y -p typescript@5.9.2 tsc` sobre `packages/dev-logger` pasa con 0 errores; `pnpm --filter @antonydevtech/dev-logger test` 13/13. `pnpm build` actualiza `app/` y `dist/` sin cambio de runtime. `Risk: none`: solo JSDoc. Sin commit; el usuario revisa.

- L14 (2026-12-06, corrección del `any` en el JSDoc): el `@param {Partial<DevLoggerOptions>} [options={}]` no resolvía a un símbolo porque el parámetro era un patrón de desestructuración; el editor mostraba `options` como `any`. Se pasó a `createLogger = (options = {}) => {}` y se desestructura dentro. `checker.getSymbolAtLocation(tag.name)` ahora devuelve `options` con tipo `Partial<DevLoggerOptions> | undefined`; `tsc` 0 errores en `packages/dev-logger`; 13/13 tests; `pnpm build` actualiza `app/` y `dist/`. `Risk: none`: solo refactor de firma interna, misma API y mismo runtime. Sin commit; el usuario revisa.

- L15 (2026-12-06, commits): la feature quedó en seis commits sobre `feat/dev-logger-integracion-vanilla-server-src`: `70d7e21` docs spec/plan/ODD, `8865255` puente global y dependencias, `f715e37` tipado de `createLogger`, `5798f32` vanilla, `762317d` spa-server y `a5bc9e2` sitio. Este commit de docs cierra la spec, actualiza el estado y deja la PR sugerida `feat(dev-logger): adopt logger in vanilla-spa-core, spa-server and src`. Sin push ni PR; el usuario decide.
