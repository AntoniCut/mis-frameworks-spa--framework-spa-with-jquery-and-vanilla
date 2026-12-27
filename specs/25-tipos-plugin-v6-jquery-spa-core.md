# SPEC 25 — Tipos públicos del plugin v6 y globales jQuery de `@antonydevtech/jquery-spa-core`

> **Estado:** Implementada
> **Depende de:** SPEC 24 (`specs/24-tipos-paquetes-npm.md`)
> **Referencia:** `references/plan/25-tipos-plugin-v6-jquery-spa-core.md`
> **Fecha:** 2026-12-27
> **Objetivo:** Que `@antonydevtech/jquery-spa-core` exponga tipos públicos del plugin v6 (`$.fn.spaWithMethodLoadFromJQuery` y sus opciones) y de los globales jQuery que usa el spike (`$`, `jQuery`, `window.$`, `window.jQuery`, `window.__spaFirstRouteLoaded`), para que el spike pueda eliminar `types/globals.d.ts` sin copiar declaraciones ni usar `compilerOptions.paths`.

## Por qué existe

La SPEC 24 dejó los tipos públicos del paquete como módulo real (`JquerySpaCoreStartOptions`, `start`), pero el plugin v6 sigue sin contrato público alcanzable:

- `packages/jquery-spa-core/src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts` existe en el tarball, pero no es alcanzable desde `types/jquery-spa-core-package.d.ts`, depende de `ConfigOptionsSPA` (definido solo en `types/config-options-spa.d.js` de la raíz del monorepo, que no viaja) y aumenta `interface JQuery` sin `@types/jquery` (`jquery@4.1.0` no trae `.d.ts`).
- `packages/jquery-spa-core/src/libs/jquery/jquery-global.d.ts` declara `Window.jQuery: JQueryStatic` y solo lo referencia `src/start.js` por triple-slash interno.
- El spike `skipe-framework-spa-jquery-vanilla` mantiene `types/globals.d.ts` con su propio `SpaPluginOptions`, `JQuerySpaElement`, `declare const $`, `declare const jQuery` y `Window`.

El dueño eligió el contrato **basado en `@types/jquery`**: el paquete declara la dependencia types-only, exporta las opciones del plugin y aumenta `JQuery`/`Window`; el spike agrega `@types/jquery` y puede borrar `types/globals.d.ts` completo.

## Alcance

**Entra:**

- Agregar `@types/jquery` (`^4.0.0` desde el catálogo del workspace) a `dependencies` de `@antonydevtech/jquery-spa-core`.
- Declarar en `packages/jquery-spa-core/types/jquery-spa-core-package.d.ts`:
  - `/// <reference types="jquery" />`.
  - `RouteManifestEntry` (`{ id, path, file }`).
  - `SpaPluginOptions` con los seis campos reales del plugin (`routeManifest`, `routeModulesBase`, `base`, `draggable`, `libLoader`, `pathThemes`), todos opcionales porque `defaultSettings` define el valor de cada uno.
  - `JquerySpaCoreStartOptions` y `start` existentes.
  - Referencia a `src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts` para cargar la augmentación de `JQuery`.
  - `declare global` con `interface Window { $: JQueryStatic; jQuery: JQueryStatic; __spaFirstRouteLoaded?: boolean; }`.
- Conservar `src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts` como única declaración de la augmentación `JQuery.spaWithMethodLoadFromJQuery`, convertida en módulo con `declare global` que importa `SpaPluginOptions` público y referenciada desde el entry público; eliminar `src/libs/jquery/jquery-global.d.ts`.
- Hacer que `src/start.js` referencie los tipos públicos en lugar de `jquery-global.d.ts`.
- Derivar `types/config-options-spa.d.js` (raíz) de `SpaPluginOptions` para no duplicar el contrato.
- Corregir el rango de `jquery` en `dependencies` de la raíz a `^4.1.0` (coincide con la versión instalada/en lockfile 4.1.0 y el vendor del paquete); `pnpm install` actualiza el lockfile sin cambiar la versión resuelta.
- Documentar el contrato y el uso de tipos en `packages/jquery-spa-core/README.md`.
- Agregar `packages/jquery-spa-core/test/public-types.test.js` como test durable del contrato (estructura del entry/plugin, dependencia `@types/jquery: catalog:` y compilación de un consumidor temporal con `tsc` en variante explícita y anidada).
- Verificar con typecheck, tests, pack, `publish --dry-run` y consumidor temporal.

**No entra:** publicar en npm, taggear, commitear, abrir PR, tocar el repo spike `skipe-framework-spa-jquery-vanilla`, cambiar el runtime del plugin/loaders, agregar subpaths de runtime ni cambiar `exports`. El cambio recomendado en el spike (agregar `@types/jquery`, `@types/gulp`, `@types/jqueryui` y `@types/node`, y borrar `types/globals.d.ts`) se documenta para después de publicar; en esta unidad el caso se verifica con un consumidor temporal con el tarball.

## Contrato

### Entrada pública (`types/jquery-spa-core-package.d.ts`)

```ts
/// <reference types="jquery" />
/// <reference path="../src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts" />

export interface RouteManifestEntry {
    id: string;
    path: string;
    file: string;
}

export interface SpaPluginOptions {
    routeManifest?: RouteManifestEntry[];
    routeModulesBase?: string;
    base?: string;
    draggable?: boolean;
    libLoader?: ((name: string) => Promise<void>) | null;
    pathThemes?: string;
}

export interface JquerySpaCoreStartOptions {
    isJQueryModule?: boolean;
    initSpa: () => void;
}

export function start(options: JquerySpaCoreStartOptions): void;

declare global {
    interface Window {
        $: JQueryStatic;
        jQuery: JQueryStatic;
        __spaFirstRouteLoaded?: boolean;
    }
}
```

### Augmentación del plugin (`src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts`)

El archivo donde se registra el plugin se conserva como única declaración de la augmentación de `JQuery`:

```ts
/// <reference types="jquery" />
import type { SpaPluginOptions } from '../../../types/jquery-spa-core-package.js';

declare global {
    interface JQuery {
        spaWithMethodLoadFromJQuery(options: SpaPluginOptions): JQuery;
    }
}

export {};
```

- `/// <reference types="jquery" />` resuelve `@types/jquery` desde la dependencia del paquete (funciona anidado en `node_modules` con pnpm, aunque el consumidor no declare `@types` en su raíz).
- `@types/jquery` aporta los globales `$` y `jQuery` (`JQueryStatic`), `JQueryStatic`, `JQuery` genérico y `JQueryStatic.fn: JQuery`. La augmentación de `interface JQuery` mergea con ese `JQuery` genérico, así que `$('#layout').spaWithMethodLoadFromJQuery({...})` devuelve el `JQuery` real (encadenable, con `.fadeIn()`, `.on()`, etc.) y `$.fn.spaWithMethodLoadFromJQuery` queda tipado.
- `Window.$` y `Window.jQuery` se declaran requeridos (`JQueryStatic`), igual que `types/global.d.ts` de la raíz del monorepo; se usan después de `start()`, que carga jQuery antes de `initSpa`. `__spaFirstRouteLoaded` queda opcional.
- El tipo `JQuery` de `spaWithMethodLoadFromJQuery` se refiere al `JQuery` de `@types/jquery`; el `return this` del plugin es compatible con `JQuery`.

### `package.json` y catálogo

- `pnpm-workspace.yaml` → `catalog`: `@types/jquery: ^4.0.0` y `@types/jqueryui: ^1.12.24` (fuente única de versión; corrección del dueño en T3).
- `package.json` raíz: `devDependencies["@types/jquery"]: "catalog:"` y `devDependencies["@types/jqueryui"]: "catalog:"`.
- `packages/jquery-spa-core/package.json` → `dependencies`: `"@types/jquery": "catalog:"` (junto a `@antonydevtech/dev-logger`). `@types/jqueryui` queda en el catálogo y la raíz, no en las dependencias del paquete porque sus tipos públicos no lo referencian. `types` y `exports` no cambian.
- El tarball publica el rango resuelto (`^4.0.0`), no el protocolo `catalog:`.

### Limpieza interna

- Se conserva `packages/jquery-spa-core/src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts` como módulo con `declare global` que importa `SpaPluginOptions` del entry público; el entry público lo referencia con `/// <reference path>`.
- Se elimina `packages/jquery-spa-core/src/libs/jquery/jquery-global.d.ts`; `src/start.js` referencia `../types/jquery-spa-core-package.d.ts`.
- `types/config-options-spa.d.js` pasa a `@typedef {import('@antonydevtech/jquery-spa-core').SpaPluginOptions} ConfigOptionsSPA`.
- Los `.d.js` internos (`types/jquery-spa-core-start.d.js`) se conservan para el `checkJs` del monorepo.

### Consumidor (spike)

Con la versión nueva publicada, el spike:

- Agrega `@types/jquery` (y, para su tooling, `@types/gulp`, `@types/jqueryui`, `@types/node` según la sugerencia del dueño) en `devDependencies`.
- Borra `types/globals.d.ts` completo.
- Mantiene `jsconfig.json` con `checkJs`, `strict`, `noImplicitAny`, `moduleResolution: "bundler"`, sin `paths`; `src/engines/jquery/main.js` compila `$('#layout').spaWithMethodLoadFromJQuery({ routeManifest, routeModulesBase, base })`.

## Plan de implementación

`references/plan/25-tipos-plugin-v6-jquery-spa-core.md`: T1 rama y documentos; T2 contrato público, dependencia, limpieza y README; T3 verificación (install/lockfile, typecheck, tests, pack/dry-run, consumidor temporal); T4 verificación independiente, revisión nativa RDD y cierre documental.

## Criterios de aceptación

- [x] `@antonydevtech/jquery-spa-core` declara `@types/jquery` en `dependencies` vía catálogo y el `package.json` del tarball lo publica como rango.
- [x] `types/jquery-spa-core-package.d.ts` exporta `RouteManifestEntry`, `SpaPluginOptions`, `JquerySpaCoreStartOptions` y `start`, aumenta `Window` y referencia la augmentación de `JQuery` como se define en el contrato.
- [x] `jquery-spa-plugin.d.ts` se conserva (augmentación de `JQuery`, referenciada por el entry y presente en el tarball); `jquery-global.d.ts` ya no existe ni viaja en el tarball; `src/start.js` usa los tipos públicos.
- [x] `types/config-options-spa.d.js` deriva de `SpaPluginOptions`.
- [x] `packages/jquery-spa-core/README.md` documenta los tipos públicos y los globales.
- [x] `packages/jquery-spa-core/test/public-types.test.js` cubre el contrato y la compilación del consumidor temporal; pasa en la suite del paquete.
- [x] `pnpm typecheck` mantiene el baseline (1296 errores) sin errores nuevos; 0 errores en `packages/jquery-spa-core` y `src/engines`.
- [x] `pnpm test` de la raíz en verde.
- [x] `pnpm --filter @antonydevtech/jquery-spa-core pack` y `publish --dry-run --access public --no-git-checks` salen con exit 0; el tarball incluye los tipos nuevos y `jquery-spa-plugin.d.ts`, y no `jquery-global.d.ts`.
- [x] Consumidor temporal en `mktemp -d` con `checkJs` + `strict` + `moduleResolution: "bundler"`, sin `paths`, compila el uso del spike con `@types/jquery` explícito y con `@types/jquery` solo transitivo (anidado en el paquete), con `@ts-expect-error` en opciones inválidas.
- [x] Spec, plan, ODD y memoria actualizados; sin commit, publish ni tag.

## Riesgos

- **Item 5** (dependencia de un paquete publicado): se agrega `@types/jquery` a `dependencies` de `@antonydevtech/jquery-spa-core`; cambia el árbol de instalación y ata los tipos a DefinitelyTyped. Mitigación: dependencia de tipos sin runtime, rango del catálogo `^4.0.0`, verificación con consumidor temporal (explícito y transitivo), typecheck contra baseline, tests y `publish --dry-run`.
- Si el consumidor instala una versión mayor incompatible de `@types/jquery`, pnpm puede dejar dos copias con globales duplicados. Mitigación: documentar que el paquete fija `^4.0.0` y que el consumidor debe alinear su `@types/jquery` a esa versión; verificar la deduplicación con el consumidor temporal.
- TypeScript 6/7 del editor: el repo fija 5.9.3; el `.d.ts` interno de la suite ya evita depender de `JQueryStatic` por una limitación observada en TS 6/7. Mitigación: verificar con 5.9.3 (gate del repo) y dejar el contrato con `/// <reference types="jquery" />` explícito; si el editor del spike usa TS 6/7, probar el consumidor con esa versión si está disponible.

## Resultado

Implementada el 2026-12-27 (rama `feat/tipos-plugin-v6-jquery-spa-core`, sin commit): `@antonydevtech/jquery-spa-core` declara `@types/jquery` en `dependencies` vía el catálogo del workspace (que también incorpora `@types/jqueryui` para la raíz), la raíz actualiza su rango `jquery` a `^4.1.0` y publica un contrato tipado completo: `types/jquery-spa-core-package.d.ts` exporta `RouteManifestEntry`, `SpaPluginOptions`, `JquerySpaCoreStartOptions` y `start`, referencia `@types/jquery` y `src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts` (conservado por corrección del dueño como fuente única de la augmentación `JQuery.spaWithMethodLoadFromJQuery`), y aumenta `Window.$`, `Window.jQuery` y `Window.__spaFirstRouteLoaded`. Se eliminó `src/libs/jquery/jquery-global.d.ts`, `src/start.js` referencia el entry público, `types/config-options-spa.d.js` deriva de `SpaPluginOptions`, el README documenta los tipos y se agregó `test/public-types.test.js` como test durable del contrato y del consumidor temporal.

Verificación: `pnpm typecheck` con **1296** errores (baseline intacto, diff crudo vacío, **0** en `packages/jquery-spa-core` y `src/engines`); `pnpm --filter @antonydevtech/jquery-spa-core test` **16/16**; `pnpm test` raíz **170/170** en siete filtros; `pack` con tarball de 430 entradas que incluye `types/jquery-spa-core-package.d.ts` y `src/plugins/.../jquery-spa-plugin.d.ts`, excluye `jquery-global.d.ts` y publica `@types/jquery: "^4.0.0"` y `@antonydevtech/dev-logger: "0.1.2"`; `publish --dry-run --access public --no-git-checks` exit 0; consumidor temporal con TS 5.9.3 (`checkJs`, `strict`, `noImplicitAny`, `moduleResolution: "bundler"`, sin `paths`) exit 0 con `@types/jquery` explícito y anidado, con `@ts-expect-error` en `draggable: 'yes'` y `start({})`; `git diff --check` limpio. Verificación independiente `gentle-ai-verify` (tarea `my5qs0gg-3-kxms`): **PASS** en S1–S6.

Revisión nativa RDD (`review-c7d1a7d2cb1e998b`, tier `high`, lentes `review-risk`, `review-resilience`, `review-readability`, `review-reliability`, transporte `pi_host_relay`, 4 model runs): **approved** (`consumed_revision` `sha256:dd65dd12f66b3f04d1fc25b0bb63e724e9aee40e35b4542c897d8e246a2e9739`, acknowledgement `gentle-ai.review-acknowledged/v1`, autoridad quemada). Hallazgos advisory no bloqueantes: `R2-plugin-doc-name`, `R2-readme-undefined-base`, `R2-stale-verification-evidence` y `R3-consumer-type-isolation`; los cuatro se corrigieron después del acknowledgement (comentario del plugin, `base` en el ejemplo del README, evidencia del plan y aislamiento del test con `cwd: root` y `types: []`), con `pnpm --filter @antonydevtech/jquery-spa-core test` **16/16** y `pnpm typecheck` en 1296 sin diferencias.

Versión sugerida (patch de tipos, runtime intacto): `@antonydevtech/jquery-spa-core` `0.1.1 -> 0.1.2`. Publicar requiere `npm login` + 2FA y lo ejecuta el dueño:

```bash
(cd packages/jquery-spa-core && npm version patch --no-git-tag-version)
pnpm --filter @antonydevtech/jquery-spa-core pack --pack-destination /tmp
pnpm --filter @antonydevtech/jquery-spa-core publish --dry-run --access public --no-git-checks
pnpm --filter @antonydevtech/jquery-spa-core publish --access public
```

Seguimiento en el spike después de publicar: actualizar `@antonydevtech/jquery-spa-core` a `0.1.2`, agregar `@types/jquery@^4.0.0` (y para su tooling `@types/gulp@^4.0.18`, `@types/jqueryui@^1.12.24`, `@types/node@^26.6.4`), borrar `types/globals.d.ts` y compilar con `tsc -p jsconfig.json --noEmit`.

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

Más el consumidor temporal fuera del repo (`mktemp -d`) con el tarball extraído en `node_modules/@antonydevtech/jquery-spa-core`, `@types/jquery` en dos variantes (raíz y anidado en el paquete) y compilación con `tsc` 5.9.3.

## Decisiones

- **D1** — Contrato basado en `@types/jquery` (opción 1 elegida por el dueño): el paquete depende de `@types/jquery@^4.0.0` vía catálogo y su entry público hace `/// <reference types="jquery" />`; no se inventan tipos mínimos de jQuery que colisionen con `@types/jquery`.
- **D2** — `SpaPluginOptions` se exporta con los seis campos opcionales (el runtime aplica `defaultSettings` a todos) y `RouteManifestEntry` propio del paquete, estructuralmente igual a `RouteManifest` de la raíz; `ConfigOptionsSPA` de la raíz pasa a derivar del tipo público.
- **D3** — `Window.$` y `Window.jQuery` quedan requeridos (`JQueryStatic`) siguiendo `types/global.d.ts` del monorepo y la premisa de `@types/jquery` (globales `$`/`jQuery` siempre presentes); `__spaFirstRouteLoaded` queda opcional.
- **D4** — El spike no se modifica en esta unidad: se documenta el cambio recomendado (agregar `@types/jquery`, `@types/gulp`, `@types/jqueryui`, `@types/node` y borrar `types/globals.d.ts`) y se valida con un consumidor temporal con el tarball. La publicación y el bump quedan para el dueño (`0.1.1` → `0.1.2` sugerido, patch de tipos).
- **D5** — Sin commit, publish ni tag real; sin cambios de runtime.
- **D6** — Corrección del dueño durante T3: `src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts` no se elimina; es la fuente única de la augmentación `JQuery.spaWithMethodLoadFromJQuery` y el entry público la referencia. Se convierte en módulo con `declare global` e importa `SpaPluginOptions` del entry público.
- **D7** — Corrección del dueño durante T3: `@types/jqueryui: ^1.12.24` también entra al catálogo del workspace y la raíz lo referencia con `catalog:`; no se agrega a `dependencies` de `jquery-spa-core` porque el contrato público del paquete no referencia tipos de jQuery UI.
- **D8** — Corrección del dueño durante T3: el rango de `jquery` en `dependencies` de la raíz pasa de `^4.0.0` a `^4.1.0`, alineado con la versión instalada y el vendor 4.1.0 del paquete; el lockfile ya resolvía 4.1.0.
