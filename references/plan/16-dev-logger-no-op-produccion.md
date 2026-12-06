# Plan — No-op de producción de `@antonydevtech/dev-logger`

> Estado: en implementación (2026-12-06)
> Spec: `specs/16-dev-logger-no-op-produccion.md`
> Rama: `feat/dev-logger-no-op-produccion`

## Contexto

- La SPEC 14 publicó el logger en `app/framework/dev-logger/` y la SPEC 15 extendió su uso a `vanilla-spa-core`, `spa-server` y `src/`.
- `pnpm build` minifica los cuatro archivos del logger a `dist/`: `index.js`, `levels.js`, `renderers.js` y `global.js`.
- `index.html` resuelve `@antonydevtech/dev-logger` a `./app/framework/dev-logger/index.js` en los dos motores.
- `global.js` importa el especificador bare, así que un swap en el import map o en el entrypoint lo alcanza.
- `pnpm build` no define `NODE_ENV`; usarlo como señal obligaría a recordar la variable.
- El requisito es que producción no ejecute ni envíe el logger, y que solo queden `console.warn` y `console.error`.

## Decisión

- Swap por entrypoint estable: `publishDevLoggerNoop` reemplaza `dist/app/framework/dev-logger/index.js` por `index.prod.js` después de minificar.
- Se borran de `dist/` `index.prod.js`, `levels.js` y `renderers.js`; se conserva `global.js`.
- La señal es la tarea `build`; no se usa `NODE_ENV` ni `spa.config.js`.
- El no-op conserva solo `warn` y `error` con prefijo plano `[scope]`; el resto es no-op.
- `app/` sigue con el logger completo de desarrollo.
- El import map no se toca.

## Estructura

```text
specs/16-dev-logger-no-op-produccion.md
references/plan/16-dev-logger-no-op-produccion.md
odd/tasks/16-dev-logger-no-op-produccion.md

packages/dev-logger/src/index.prod.js
packages/dev-logger/test/dev-logger-prod.test.js

packages/spa-build/src/dev-logger-prod.js
packages/spa-build/src/create-gulp-tasks.js
packages/spa-build/test/dev-logger-prod.test.js
packages/spa-build/types/dev-logger-prod.d.js

AGENTS.md
README.md
```

## Pasos

1. Crear la rama `feat/dev-logger-no-op-produccion` desde `main` limpio (`50d7b4e`), la spec 16, este plan y el ODD.
2. Crear `index.prod.js` con el contrato del no-op y su test; correr `pnpm --filter @antonydevtech/dev-logger test`.
3. Crear `swapDevLoggerEntry()`, sus tipos y su test; sumar `publishDevLoggerNoop` al `build` después del minificado.
4. Actualizar `AGENTS.md` y `README.md`; correr `pnpm test`, `pnpm build` con jquery y vanilla, `pnpm preview`, smoke en dev y `git diff --check`; cerrar spec y ODD.

## Verificación

| Comprobación | Esperado |
| --- | --- |
| `pnpm --filter @antonydevtech/dev-logger test` | Tests del logger de desarrollo y del no-op |
| `pnpm --filter @antonydevtech/spa-build test` | Tests de rutas y del swap |
| `pnpm test` | Todos los paquetes en verde |
| `SPA_ENGINE=jquery pnpm build` | Build completo y `dist/app/framework/dev-logger/` con `index.js` y `global.js` |
| `SPA_ENGINE=vanilla pnpm build` | Build completo y el mismo resultado |
| `dist/index.html` | Import map intacto hacia `index.js` |
| `dist/app/framework/dev-logger/index.js` | `console.warn`/`console.error`, sin `%c`, banner ni `LEVELS` |
| `pnpm preview` + smoke | Sin banner ni `info`/`debug`/`success`; warn/error si se provoca |
| `pnpm dev` + smoke | Logger completo con scopes |
| `git diff --check` con `core.whitespace=cr-at-eol` | Limpio |

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Falta `index.prod.js` o cambia de nombre | El build falla con un error que nombra el archivo; el test del helper lo cubre |
| `terser` altera el export del no-op | Se inspecciona `dist/index.js` y se conserva el export en el test |
| Queda una referencia directa a `levels.js`/`renderers.js` | Se borran y se verifica con grep |
| `app/` conserva `index.prod.js` | No se carga; se documenta que solo lo usa el build |
| El import map se rompe al minificar | No se toca `minifyRootIndex`; se verifica `dist/index.html` en ambos motores |
| `spa-loading-effect` sigue con `console.log('\n')` | Fuera de alcance; follow-up separado |
| Un `index.js` cacheado sirve el logger viejo | El contenido cambia en cada build; la política de caché del servidor decide la revalidación |
