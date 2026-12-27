# Plan — SPEC 25 Tipos públicos del plugin v6 y globales jQuery de `@antonydevtech/jquery-spa-core`

> **Spec:** `specs/25-tipos-plugin-v6-jquery-spa-core.md`
> **Fecha:** 2026-12-27

## Archivos afectados

```text
pnpm-workspace.yaml                                              (catálogo: @types/jquery y @types/jqueryui)
package.json                                                     (devDependencies @types/jquery y @types/jqueryui vía catálogo; dependencies jquery ^4.1.0)
packages/jquery-spa-core/
  package.json                                                   (dependency @types/jquery vía catálogo)
  README.md                                                      (sección de tipos públicos y globales)
  types/jquery-spa-core-package.d.ts                             (RouteManifestEntry, SpaPluginOptions, Window y reference al plugin)
  src/start.js                                                   (referencia a tipos públicos; se quita jquery-global)
  src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts  (conservado: augmentación JQuery con declare global)
  src/libs/jquery/jquery-global.d.ts                             (eliminado)
  test/public-types.test.js                                      (nuevo: test durable del contrato y consumidor tsc)
types/config-options-spa.d.js                                    (deriva de SpaPluginOptions)
specs/25-tipos-plugin-v6-jquery-spa-core.md                      (nuevo)
references/plan/25-tipos-plugin-v6-jquery-spa-core.md            (nuevo)
odd/tasks/25-tipos-plugin-v6-jquery-spa-core.md                  (nuevo)
pnpm-lock.yaml                                                   (actualizado por pnpm install)
```

## Pasos

**T1 — Rama y documentos ODD.** Rama `feat/tipos-plugin-v6-jquery-spa-core` desde `main` limpio; crear spec 25, este plan y `odd/tasks/25-tipos-plugin-v6-jquery-spa-core.md` con mirror en Engram y `todo` visible. Sin commit.

**T2 — Contrato público, dependencia y limpieza.**

- `pnpm-workspace.yaml`: agregar `@types/jquery: ^4.0.0` y `@types/jqueryui: ^1.12.24` al `catalog`.
- `package.json` raíz: `"@types/jquery": "catalog:"` y `"@types/jqueryui": "catalog:"`.
- `packages/jquery-spa-core/package.json`: agregar `"@types/jquery": "catalog:"` en `dependencies`.
- `packages/jquery-spa-core/types/jquery-spa-core-package.d.ts`: mantener `JquerySpaCoreStartOptions`/`start`; agregar `/// <reference types="jquery" />`, `/// <reference path="../src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts" />`, `RouteManifestEntry`, `SpaPluginOptions`, y `declare global` con `interface Window { $: JQueryStatic; jQuery: JQueryStatic; __spaFirstRouteLoaded?: boolean; }`.
- Conservar `src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts` como módulo con `declare global { interface JQuery { spaWithMethodLoadFromJQuery(options: SpaPluginOptions): JQuery; } }` que importa `SpaPluginOptions` de `../../../types/jquery-spa-core-package.js` (corrección del dueño, D6 de la spec).
- Eliminar `src/libs/jquery/jquery-global.d.ts`.
- `src/start.js`: reemplazar la referencia a `./libs/jquery/jquery-global.d.ts` por `../types/jquery-spa-core-package.d.ts`.
- `types/config-options-spa.d.js`: `@typedef {import('@antonydevtech/jquery-spa-core').SpaPluginOptions} ConfigOptionsSPA`.
- `packages/jquery-spa-core/README.md`: documentar tipos públicos, dependencia `@types/jquery` y globals; aclarar que es dependencia types-only.
- `packages/jquery-spa-core/test/public-types.test.js`: test durable que valida la estructura del entry/plugin/eliminación y compila un consumidor temporal con `tsc` en variantes `@types/jquery` explícita y anidada.
- `pnpm install` para actualizar el lockfile y enlazar la dependencia en el workspace.

**T3 — Verificación.**

- `pnpm typecheck` completo y comparación contra el baseline de `/tmp/typecheck-before-25.txt` (1296 errores): sin errores nuevos; 0 en `packages/jquery-spa-core` y `src/engines`.
- `pnpm test` de la raíz y `pnpm --filter @antonydevtech/jquery-spa-core test` (incluye `public-types.test.js`).
- `pnpm --filter @antonydevtech/jquery-spa-core pack --pack-destination /tmp`: listar el tarball (`tar -tzf`) y auditar `package.json` empaquetado (types, exports, dependencia `@types/jquery` con rango, `dev-logger` con `workspace:*` resuelto). Confirmar que viaja `jquery-spa-plugin.d.ts` y que no viaja `jquery-global.d.ts`.
- `pnpm --filter @antonydevtech/jquery-spa-core publish --dry-run --access public --no-git-checks`.
- Consumidor temporal en `mktemp -d`:
  - Extraer el tarball en `node_modules/@antonydevtech/jquery-spa-core`.
  - Variante A: `@types/jquery` explícito en el `node_modules/@types` del consumidor (lo que haría el spike).
  - Variante B: `@types/jquery` solo anidado en `node_modules/@antonydevtech/jquery-spa-core/node_modules/@types/jquery` (como lo instalaría pnpm por la dependencia declarada).
  - `tsconfig.json` con `checkJs`, `strict`, `noImplicitAny`, `moduleResolution: "bundler"`, sin `paths`; `main.js` con el uso del spike (`import { start } from '@antonydevtech/jquery-spa-core'; $('#layout').spaWithMethodLoadFromJQuery({ routeManifest, routeModulesBase, base }).fadeIn();`, `jQuery('#layout')...`, `window.$`, `window.jQuery`, `window.__spaFirstRouteLoaded`, `SpaPluginOptions` importado) y `@ts-expect-error` para opción inválida.
  - Compilar con el `tsc` 5.9.3 del repo; exit 0 en ambas variantes.
- `git diff --check`; limpiar tarball y temporales.

**T4 — Verificación independiente, revisión nativa y cierre.**

- Verificación independiente `gentle-ai-verify` (riesgo alto, ítem 5) con PASS en S1–S5.
- Revisión nativa RDD (`gentle_review` assess/inspect/start/captures/acknowledge) según el switch activo; relatar forensics y resultado.
- Actualizar spec 25 a `Implementada` con `Resultado` y criterios tildados; plan con evidencia; ODD 25 con log y tareas; mirror Engram y `todo`; dejar en la respuesta la versión sugerida (`0.1.2`) y los comandos de bump/publicación sin ejecutarlos.

## Evidencia de cierre

Implementado en la rama `feat/tipos-plugin-v6-jquery-spa-core` sin commit. Archivos: `pnpm-workspace.yaml`, `package.json`, `pnpm-lock.yaml`, `packages/jquery-spa-core/{package.json,README.md,types/jquery-spa-core-package.d.ts,src/start.js,test/public-types.test.js}`, `packages/jquery-spa-core/src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts` (conservado como augmentación), baja de `packages/jquery-spa-core/src/libs/jquery/jquery-global.d.ts`, `types/config-options-spa.d.js`, `specs/25-tipos-plugin-v6-jquery-spa-core.md` y `references/plan/25-tipos-plugin-v6-jquery-spa-core.md`.

Verificación observada:

- `pnpm install`: exit 0, lockfile actualizado con el catálogo, `@types/jquery` 4.0.1 enlazado en `packages/jquery-spa-core/node_modules/@types/jquery`.
- `pnpm typecheck`: exit 2 esperado, **1296** errores antes y después, diff crudo vacío, **0** en `packages/jquery-spa-core` y **0** en `src/engines`.
- `pnpm --filter @antonydevtech/jquery-spa-core test`: **16/16** (incluye 4 casos nuevos de `public-types.test.js`).
- `pnpm test` de la raíz: exit 0, **170/170** en siete filtros (11 API + 58 spa-server + 33 spa-build + 20 dev-logger + 16 jquery-spa-core + 25 vanilla-spa-core + 7 spa-loading-effect).
- `dependencies.jquery` de la raíz: `^4.1.0` (resuelta e instalada 4.1.0; corrección del dueño D8).
- `pack` a `/tmp`: tarball con **430** entradas, `types/jquery-spa-core-package.d.ts` y `src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts` presentes, `src/libs/jquery/jquery-global.d.ts` ausente; `package.json` empaquetado con `@types/jquery: "^4.0.0"` y `@antonydevtech/dev-logger: "0.1.2"`.
- `publish --dry-run --access public --no-git-checks`: exit 0 (`There are no new packages that should be published`).
- Consumidor temporal (`mktemp -d`, TS 5.9.3, `checkJs` + `strict` + `noImplicitAny` + `moduleResolution: "bundler"`, sin `paths`): variante `@types/jquery` explícito y variante anidada solo en el paquete, ambas exit 0; `@ts-expect-error` consumidos para `draggable: 'yes'` y `start({})` sin `initSpa`.
- `git diff --check`: limpio.
- Verificación independiente `gentle-ai-verify` (tarea `my5qs0gg-3-kxms`): **PASS** en S1–S6.
- Revisión nativa RDD (`review-c7d1a7d2cb1e998b`): **approved** (`consumed_revision` `sha256:dd65dd12…`, acknowledgement `gentle-ai.review-acknowledged/v1`, autoridad quemada); 4 hallazgos advisory no bloqueantes corregidos después del acknowledgement (comentario del plugin, `base` en README, evidencia de cierre del plan y aislamiento del consumidor temporal con `cwd`/`types: []`).
- `pnpm test` final tras las correcciones advisory: exit 0, **170/170** en siete filtros; `packages/jquery-spa-core/test/public-types.test.js` aislado con `cwd: root` y `types: []` pasa **16/16** en la suite del paquete; `pnpm typecheck` 1296 sin diferencias; `git diff --check` limpio.

## Verificación

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm --filter @antonydevtech/jquery-spa-core pack --pack-destination /tmp
tar -tzf /tmp/antonydevtech-jquery-spa-core-0.1.1.tgz
pnpm --filter @antonydevtech/jquery-spa-core publish --dry-run --access public --no-git-checks
git diff --check
```

Más el consumidor temporal fuera del repo en sus dos variantes de `@types/jquery`.

## Riesgos

- **Item 5** (dependencia de paquete publicado): `@types/jquery` en `dependencies` de `jquery-spa-core`. Mitigado con rango del catálogo, consumidor temporal (explícito y transitivo), typecheck contra baseline, tests y dry-run.
- Conflicto de declaraciones `Window` con `types/global.d.ts` de la raíz si los modificadores no coinciden: se declara `Window.$`/`Window.jQuery` requeridos igual que la raíz y se verifica con `pnpm typecheck`.
- Resolución de `/// <reference types="jquery" />` desde el paquete instalado: cubierta con la variante B (anidada) del consumidor temporal.
- Ciclo entre `types/jquery-spa-core-package.d.ts` (reference path al plugin) y `jquery-spa-plugin.d.ts` (import type de `SpaPluginOptions`): resuelto por TypeScript en el monorepo y en el consumidor temporal; verificado con typecheck y variantes A/B.
