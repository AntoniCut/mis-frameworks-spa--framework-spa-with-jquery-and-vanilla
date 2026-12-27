# ODD — SPEC 25 Tipos públicos del plugin v6 y globales jQuery de `@antonydevtech/jquery-spa-core`

Objetivo, alcance y criterios: `specs/25-tipos-plugin-v6-jquery-spa-core.md` (fuente de verdad, no se copia aquí).
Plan: `references/plan/25-tipos-plugin-v6-jquery-spa-core.md`.
Rama: `feat/tipos-plugin-v6-jquery-spa-core` desde `main` (`b3f2e82`). Entrega: el dueño revisa el diff; sin commit, publish ni tag en esta unidad.

## Specs

- S1 — Objetivo del dueño (verbatim): "que @antonydevtech/jquery-spa-core exponga tipos públicos del plugin v6 y de los globales que usa el spike ($, jQuery, $.fn.spaWithMethodLoadFromJQuery y sus opciones), para que el spike pueda eliminar o reducir types/globals.d.ts."
- S2 — Contrato elegido por el dueño (opción 1, "Basada en @types/jquery"): `jquery-spa-core` declara `@types/jquery@^4.0.0` en `dependencies` vía catálogo y su entry público `types/jquery-spa-core-package.d.ts` hace `/// <reference types="jquery" />`; exporta `RouteManifestEntry`, `SpaPluginOptions` (`routeManifest`, `routeModulesBase`, `base`, `draggable`, `libLoader`, `pathThemes`, todos opcionales), `JquerySpaCoreStartOptions` y `start`; referencia `src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts`, que aumenta `interface JQuery { spaWithMethodLoadFromJQuery(options: SpaPluginOptions): JQuery; }`; el entry aumenta `interface Window { $: JQueryStatic; jQuery: JQueryStatic; __spaFirstRouteLoaded?: boolean; }`. El catálogo del workspace también incorpora `@types/jqueryui: ^1.12.24` y la raíz lo referencia con `catalog:` (corrección del dueño durante T3, D7), sin sumarlo a `dependencies` de `jquery-spa-core`.
- S3 — Limpieza interna y fuente única: se conserva `src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts` como módulo con `declare global` (augmentación de `JQuery`) que importa `SpaPluginOptions` y el entry público referencia; se elimina `src/libs/jquery/jquery-global.d.ts`; `src/start.js` referencia `../types/jquery-spa-core-package.d.ts`; `types/config-options-spa.d.js` deriva de `SpaPluginOptions`; `packages/jquery-spa-core/README.md` documenta tipos y globales.
- S4 — Sugerencia del dueño (verbatim): "Una sugerencia. En el skipe habria que instalar los @ types de las dependencias. \"@types/gulp\": \"^4.0.18\", \"@types/jquery\": \"^4.0.0\", \"@types/jqueryui\": \"^1.12.24\", \"@types/node\": \"^26.6.4\"". Compatible con el contrato: el spike agrega `@types/jquery` (y los otros `@types` para su tooling) y borra `types/globals.d.ts` completo. En esta unidad el spike no se toca; se documenta el cambio para después de publicar y se verifica con un consumidor temporal con el tarball.
- S5 — Proceso del dueño (verbatim): "Seguí ODD del repo (AGENTS.md): leé primero AGENTS.md, jsconfig.json, packages/jquery-spa-core/{package.json, types,src/plugins/...,src/libs/jquery/...} y el spike; proponé contrato/spec en specs/NN-slug.md (siguiente número, 25), rama desde main, plan en references/plan/, tests y verificación. No commitear, publicar ni taggear sin que lo pida." y "Antes de tocar código, decime las opciones de contrato y cuál recomendás." (cumplido: opciones 1–3 explicadas y opción 1 elegida).
- S6 — Verificación: `pnpm install` actualiza lockfile; `pnpm typecheck` mantiene el baseline de 1296 errores sin errores nuevos y 0 en `packages/jquery-spa-core` y `src/engines`; `pnpm test` de la raíz en verde; `pack` + `tar -tzf` + auditoría del `package.json` empaquetado + `publish --dry-run --access public --no-git-checks` exit 0; consumidor temporal en `mktemp -d` con `checkJs`/`strict`/`noImplicitAny`/`moduleResolution: "bundler"` sin `paths` compila el uso del spike con `@types/jquery` explícito y anidado (transitivo), con `@ts-expect-error` en opciones inválidas; `git diff --check` limpio; verificación independiente `gentle-ai-verify` y revisión nativa RDD.
- S7 — Cierre documental: spec 25 en `Implementada` con `Resultado`, plan con evidencia, ODD y mirror Engram al día, `todo` cerrado, versión sugerida (`0.1.2`) y comandos de bump/publicación listos sin ejecutar; sin commit, publish ni tag.
- S8 — Corrección del dueño (verbatim): "En dependences tengo jquery 4.0.0, deberia ser la 4.1.0". El rango `jquery` en `dependencies` de la raíz pasa a `^4.1.0` (la versión instalada y el lockfile ya son 4.1.0; el vendor del paquete es 4.1.0); `pnpm install` actualiza el lockfile.

## Tasks

- [x] T1 — S1–S7 — inline — rama `feat/tipos-plugin-v6-jquery-spa-core` y documentos (spec 25, plan 25, ODD, mirror Engram, `todo`).
- [x] T2 — S1–S4 — delegado a `gentle-ai-worker` (context backstop) — contrato público, catálogo/dependencia `@types/jquery`, limpieza interna, `ConfigOptionsSPA` y README.
- [x] T3 — S6 — inline + `gentle-ai-verify` — install/lockfile, typecheck, tests, pack/dry-run, consumidor externo, `public-types.test.js` y `git diff --check`.
- [x] T4 — S7 — inline — verificación independiente, revisión nativa RDD, cierre documental y comandos sugeridos.
- [x] T5 — S8 — inline — rango `jquery: ^4.1.0` en la raíz y re-verificación.

## Log

- L1 (2026-12-27, pedido original, verbatim):

```text
Trabajo en dos repos:

- Monorepo (donde se cambia): /home/antonydev/antonydev-desarrollos/mis-frameworks-spa/framework-spa-with-jquery-and-vanilla
- Spike consumidor (referencia): /home/antonydev/antonydev-desarrollos/mis-frameworks-spa/skipe-framework-spa-jquery-vanilla

-  Contexto: SPEC 24 ya quedó implementada, publicada y con releases (dev-logger 0.1.2, jquery-spa-core 0.1.1, spa-loading-effect 0.1.1). 
   El spike ya consume los tipos desde node_modules y solo conserva types/globals.d.ts. 
   En Engram está el handoff: jquery-spa-core/tipos-plugin-v6 y odd/24-tipos-paquetes-npm/tasks.

-  Objetivo: que @antonydevtech/jquery-spa-core exponga tipos públicos del plugin v6 y de los globales que usa el spike 
   ($, jQuery, $.fn.spaWithMethodLoadFromJQuery y sus opciones), para que el spike pueda eliminar o reducir types/globals.d.ts.

-  Diagnóstico ya hecho (no lo repitas):
  - packages/jquery-spa-core/src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts 
    existe en el tarball pero no es alcanzable desde types/jquery-spa-core-package.d.ts; 
    usa ConfigOptionsSPA (definido solo en types/config-options-spa.d.js de la raíz del monorepo) 
    e interface JQuery (sin @types/jquery; jquery@4.1.0 no trae .d.ts).
  - packages/jquery-spa-core/src/libs/jquery/jquery-global.d.ts declara Window.jQuery: JQueryStatic 
    y solo lo referencia src/start.js por triple-slash interno.
  - El spike usa $('#layout').spaWithMethodLoadFromJQuery({...}) en src/engines/jquery/main.js con checkJs + strict + noImplicitAny.

-  Seguí ODD del repo (AGENTS.md): leé primero AGENTS.md, jsconfig.json, packages/jquery-spa-core/{package.json,
   types,src/plugins/...,src/libs/jquery/...} y el spike; proponé contrato/spec en specs/NN-slug.md (siguiente número, 25), 
   rama desde main, plan en references/plan/, tests y verificación. No commitear, publicar ni taggear sin que lo pida. 
   Antes de tocar código, decime las opciones de contrato y cuál recomendás.

-  Una sugerencia. En el skipe habria que instalar los @ types de las dependencias.
        "@types/gulp": "^4.0.18",
        "@types/jquery": "^4.0.0",
        "@types/jqueryui": "^1.12.24",
        "@types/node": "^26.6.4",
```

- L2 (2026-12-27, decisión de contrato): se presentaron tres opciones con explicación (1 basada en `@types/jquery`, 2 autocontenida sin `@types/jquery`, 3 híbrida por subpaths). El dueño respondió "Explica las 3 opciones antes de elegir"; se ampliaron pros/contras, colisión verificada TS2451 de la opción 2 con `@types/jquery` y comparación; el dueño eligió la opción 1 ("Basada en @types/jquery"). Decisión registrada en spec 25 (D1–D5).
- L3 (2026-12-27, corrección del dueño, verbatim): "Una sugerencia. Este archivo:  src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts  (eliminado)\n   Es donde yo registro el plugin $.fn.spaWithMethodLoadFromJQuery = function (options) { }\n   Creo que no hay que eliminarla." Se restauró el archivo como módulo con `declare global` que importa `SpaPluginOptions` del entry público; el entry público lo referencia con `/// <reference path>`; queda como fuente única de la augmentación de `JQuery`. Decisión D6 en la spec; plan y S3 actualizados. `jquery-global.d.ts` sigue eliminado. Re-verificado: typecheck 1296 sin diferencias (0 en paquete y `src/engines`), pack incluye `jquery-spa-plugin.d.ts` y no `jquery-global.d.ts`, consumidor temporal A/B exit 0, `git diff --check` limpio.
- L4 (2026-12-27, corrección del dueño, verbatim): "Tambien pon en catalog los tipos de jqueryUI". Se agregó `@types/jqueryui: ^1.12.24` al `catalog` de `pnpm-workspace.yaml` y la raíz pasó a `devDependencies["@types/jqueryui"]: "catalog:"` (D7); `pnpm install` actualizó el lockfile; `pnpm typecheck` sigue en 1296 con 0 diferencias, 0 en el paquete y `src/engines`. `@types/jqueryui` no se agrega a `dependencies` de `jquery-spa-core`.
- L5 (2026-12-27, T2/T3): T2 implementado por `gentle-ai-worker` (tarea `my5q97r8-2-j070`) y ajustado por D6: dependencia `@types/jquery: catalog:` en `jquery-spa-core`, entry público con `RouteManifestEntry`, `SpaPluginOptions`, `Window` y references a `@types/jquery` y `jquery-spa-plugin.d.ts`, `jquery-spa-plugin.d.ts` conservado como módulo con `declare global`, `jquery-global.d.ts` eliminado, `start.js` referencia el entry, `types/config-options-spa.d.js` deriva de `SpaPluginOptions`, README documenta tipos y globales; `pnpm install` (exit 0, lockfile con catálogo y dependencia), `pnpm typecheck` 1296 sin diferencias (0 en paquete y `src/engines`). T3: `pnpm --filter @antonydevtech/jquery-spa-core test` 16/16 con el nuevo `test/public-types.test.js` (4 casos), `pnpm test` raíz 170/170 en siete filtros; `pack` a `/tmp` con 430 entradas, `types/jquery-spa-core-package.d.ts` y `jquery-spa-plugin.d.ts` presentes, `jquery-global.d.ts` ausente, `package.json` empaquetado con `@types/jquery: "^4.0.0"` y `@antonydevtech/dev-logger: "0.1.2"`; `publish --dry-run --access public --no-git-checks` exit 0 (`There are no new packages that should be published`); consumidor temporal (`mktemp -d`, TS 5.9.3, `checkJs`+`strict`+`noImplicitAny`+`moduleResolution: "bundler"`, sin `paths`) exit 0 en variante `@types/jquery` explícito y anidado, con `@ts-expect-error` consumidos; `git diff --check` limpio; verificación independiente `gentle-ai-verify` (tarea `my5qs0gg-3-kxms`): PASS en S1–S6. Sin commit, publish ni tag.
- L6 (2026-12-27, corrección del dueño, verbatim): "En dependences tengo jquery 4.0.0, deberia ser la 4.1.0". Se actualizó `dependencies.jquery` de la raíz de `^4.0.0` a `^4.1.0` (D8); `pnpm install` actualizó el lockfile (la versión resuelta ya era 4.1.0); `pnpm typecheck` sigue en 1296 sin diferencias, 0 en el paquete y `src/engines`; `git diff --check` limpio. El cambio invalidó el consentimiento RDD pedido antes de esta corrección: se rehízo `inspect`/`start` sobre el candidato final.
- L7 (2026-12-27, revisión nativa RDD): switch RDD on; `assess` con `escalate` ítem 5 → `risk: high`. `inspect` con selección de 4 untracked → `start`; el primer consentimiento quedó atado al target previo (`a4ff…`), el segundo (`8e7c…`) falló con `stale_target_identity` porque un `chmod 755` de `jquery-spa-plugin.d.ts` cambió el árbol; la reconciliación por `status` + `select-intended-untracked` re-negoció el target estable `fa85f2e59f875f818a1d6b9ea060171bba2fb395aef3a49780605e708efddd56` (`review-c7d1a7d2cb1e998b`, 14 archivos, 727 líneas), consentimiento `99732a11-8fdd-41e3-934e-011c068c8def` respondido `granted` vía `answer-consent` → lineage creado `reviewing`, tier `high`, lentes `review-risk`, `review-resilience`, `review-readability`, `review-reliability`. Forecast de grupo: `transport: pi_host_relay`, `model_runs: 4`, 4 lentes; captura con `reviewerRunAcknowledged: true` → **approved** (`consumed_revision: sha256:dd65dd12f66b3f04d1fc25b0bb63e724e9aee40e35b4542c897d8e246a2e9739`). Advisories no bloqueantes: `R2-plugin-doc-name` (suggestion), `R2-readme-undefined-base` (warning), `R2-stale-verification-evidence` (warning), `R3-consumer-type-isolation` (warning); claims originales en inglés registrados en la respuesta de cierre. Acknowledgement exacto ejecutado: `gentle-ai.review-acknowledged/v1`, autoridad quemada, `delivery: ordinary-repository-policy`.
- L8 (2026-12-27, correcciones advisory posteriores al acknowledgement): comentario de `jquery-spa-plugin.d.ts` aclarado; `const base` agregado al ejemplo del README; evidencia del plan corregida; `public-types.test.js` aislado con `cwd: root` y `types: []` en el tsconfig del consumidor (variantes explícita y anidada siguen pasando). `pnpm --filter @antonydevtech/jquery-spa-core test` **16/16**, `pnpm typecheck` 1296 con diff crudo vacío (0 en paquete y `src/engines`), `git diff --check` limpio; `pnpm test` raíz final exit 0, **170/170** en siete filtros. Sin commit, publish ni tag.
- L9 (2026-12-27, commits y PR): commits locales en la rama antes de publicar, tres slices de trabajo (cada uno ≤400 líneas; total 722 líneas con docs, 306 de código+test y lockfile excluido): `7db6cdd` dependencias/catálogo `@types/jquery` + `@types/jqueryui` + `jquery` de la raíz a `^4.1.0`; `c791566` contrato público de tipos, limpieza de `jquery-global.d.ts`, `start.js`, `ConfigOptionsSPA`, README y `public-types.test.js`; commit de documentación de esta rama con spec 25, plan 25 y este ODD. PR abierta contra `main`; sin publish ni tag.
