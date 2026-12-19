# ODD — SPEC 20 Caracterización y publicación de `@antonydevtech/vanilla-spa-core@0.1.0`

Objetivo, alcance y criterios: `specs/20-publicacion-vanilla-spa-core.md` (fuente de verdad, no se copia aquí).
Plan: `references/plan/20-publicacion-vanilla-spa-core.md`.
Rama: `feat/vanilla-spa-core-publicacion-npm`. Entrega: el usuario revisa y commitea. Verificación: `pnpm --filter @antonydevtech/vanilla-spa-core test`, `pnpm test`, `pnpm typecheck` y smoke manual con `SPA_ENGINE=vanilla`.

## Specs

- S1 — Infraestructura de test: `node:test` + `jsdom` (ya en el lockfile por la SPEC 18) como `devDependency` del paquete, script `test` propio y el paquete sumado a la cadena `pnpm test` de la raíz.
- S2 — Arranque y manifiesto: `start({ initSpa })` llama al callback y no inicializa el motor; `start(options)` y `spaLoaderContentHtml(options)` inicializan; ruta inicial desde `routeManifest`; desconocida en `init` → ruta 404 + `replaceState`.
- S3 — Contrato de ruta: `import(`${routeModulesBase}/${file}.js`)`, primer export (`Object.values(mod)[0]`), módulo roto que no se reintenta.
- S4 — Carga e inyección: `fetch`, `DOMParser` sobre documento inerte, `DocumentFragment` con `importNode`, URLs relativas reescritas contra la URL de origen.
- S5 — Errores y aborto: HTTP no-ok (`HTTP <status> <statusText> — No se pudo cargar el contenido.`) y error de red (`Error de red: no se pudo conectar con <url>.`) pintados sin rechazar; `AbortError` propaga; navegación nueva aborta la anterior.
- S6 — Historial y eventos: `pushState` sólo en `click`, `replaceState` en `init`, `popstate` nunca push; `spa:route-loaded`, `spa:first-route-loaded` una vez por sesión y `spa:route-load-error`.
- S7 — Componentes y 404: `components` con URL ausente oculta y vacía; navbar ausente no rompe; `loadNotFoundRoute` sin ruta 404 no rompe.
- S8 — No regresión de 20a: ningún archivo de `packages/vanilla-spa-core/src` cambia de comportamiento; `pnpm test` de la raíz verde; `pnpm typecheck` no suma errores.
- S9 — Generación v6: motor movido a `src/plugins/spa-loader-content-html/v6/spa-loader-content-html.js` (convención de `jquery-spa-core`; ajustes en `exports`, `start.js`, `/// <reference>` y `urlInput` de Shiki), logger `version: '6.0.0'`, textos del demo de `v5` a `v6` y HTML Shiki regenerado.
- S10 — Publicación: metadata npm (`0.1.0`, sin `private` ni `engines`, `files`, `publishConfig.access`, `repository.directory`, `author`, `keywords`), `LICENSE`, README, docs publicables; tarball auditado sin `test/` ni `node_modules/`, `publish --dry-run --no-git-checks` con destino correcto e instalación del tarball fuera del repo con smoke `SPA_ENGINE=vanilla`.

## Tasks

- [x] T1 — S1-S10 — inline — rama, spec, plan y ODD (rama `feat/vanilla-spa-core-publicacion-npm`, sin commitear: la revisa el dueño).
- [x] T2 — S1 — inline — `jsdom`, script `test`, cadena de la raíz, helpers, fixtures y test de humo (sin commitear: lo revisa el dueño).
- [x] T3 — S2-S3 — delegado a `gentle-ai-worker` (context backstop) — tests de arranque, manifiesto y contrato de ruta (A1–A3); sin commitear: lo revisa el dueño.
- [x] T4 — S4-S7 — delegado a `gentle-ai-worker` (context backstop) — tests de carga, errores, aborto, historial, eventos, componentes y 404 (A4–A10) y cierre de 20a; sin commitear: lo revisa el dueño.
- [x] T5 — S9-S10 — delegado a `gentle-ai-worker` (context backstop) — move del motor a `src/plugins/spa-loader-content-html/v6/` (4 ajustes), logger `6.0.0`, metadata, `LICENSE`, README y docs publicables; sin commitear: lo revisa el dueño.
- [ ] T6 — S9-S10 — inline — tarball, dry-run, instalación fuera del repo, textos del demo a v6 con Shiki regenerado y cierre.

## Log

- L1 (2026-12-13, pedido original, verbatim):

```text
Actualiza el documento y Que seria lo que viene para el proximo dia vanilla-spa-core o spa-build
```

y

```text
Commitea y la spec 20 ya la vemos la semana que viene. Guardala en memória.
```

- L2 (2026-12-19, pedido que arranca la spec, verbatim):

```text
Arranca la spec-20, plan y odd para vanilla-spa-core
```

- L3 (2026-12-13, decisión registrada en memoria #384 `spec-20-vanilla-spa-core`): SPEC 20 = `vanilla-spa-core` en dos unidades. 20a suite de caracterización espejo de la SPEC 18; 20b publicación con generación v6 (`@version 6.0.0`), metadata `0.1.0`, pack + auditoría del tarball + instalación fuera del repo, y al final los 14 textos del demo de `v5` a `v6`. Orden de pendientes del repo: `vanilla-spa-core` → `spa-loading-effect` (plan propio en `references/plan/publicar-spa-loading-effect-en-npm.md`) → `spa-server` → `spa-build` último. La receta de publicación vive en `references/docs/como-hacer-una-release.md`.
- L4 (2026-12-19, decisiones del agente al escribir la spec y el plan): (a) `jsdom` se declara como `devDependency` del paquete; ya está en el lockfile por la SPEC 18, así que no entra un paquete nuevo al repo; (b) `test/server.js` y `test/fixture/` se conservan como fixtures manuales y los tests usan un servidor efímero propio; (c) la publicación real en npm la hace el dueño con sus credenciales y 2FA — el agente deja tarball auditado y dry-run verdes; (d) sin `engines` en el `package.json`, igual que `jquery-spa-core`; (e) si un test contradice el código, se corrige el test y se documenta el desvío (criterio de la SPEC 18); (f) el script `test` no necesita `--experimental-test-module-mocks` porque el motor vanilla no tiene ramas de import de loaders que mockear.
- L5 (2026-12-19, T1 verificada): rama `feat/vanilla-spa-core-publicacion-npm` creada desde `main` (árbol limpio). Escritos `specs/20-publicacion-vanilla-spa-core.md` (S: 20a caracterización A1–A10 + 20b publicación; CA1–CA8), `references/plan/20-publicacion-vanilla-spa-core.md` (T1–T6, estructura, riesgos) y este `odd/tasks/20-publicacion-vanilla-spa-core.md`. Mapa del paquete verificado con un explorador (evidencia `path:line` en la spec y el plan): sin rutas duras a `app/`, `framework/`, `node_modules` ni vendors; sin `desktop.ini`; textos `v5` = 14 constantes en `src/scripts/pages/stack/*-page.{esm,cjs}.js`. Espejo en Engram: topic `odd/20-publicacion-vanilla-spa-core/tasks`. Sin commit: el dueño revisa y commitea.
- L6 (2026-12-19, pedido del dueño, verbatim):

```text
Me refiero a que si el plugin vive en /plugins/spa-loader-content-html/v6/spa-loader-content-html.js
como en el plugin jquery-spa-core.
```

Decisión: el motor se mueve a `src/plugins/spa-loader-content-html/v6/spa-loader-content-html.js` en T5 (20b), no antes, porque es un cambio de código y T2–T4 son 20a. Impacto verificado: `exports["./spa-loader-content-html.js"]` del `package.json` (el specifier público no cambia), import de `src/start.js:12`, `/// <reference>` y banner del loader (pasan a `../../../../types/`), y `urlInput` de Shiki en `src/routes/route-vanilla-spa-core-page.js:54` (`vanillaSpaCoreSrc = ${base}/packages/vanilla-spa-core/src` en `src/routes/paths.js:38`). `copyFrameworkVanillaSpaCore` copia recursivo (`packages/spa-build/src/build-paths.js:243`) y el import map de prefijo (`index.html:147`) no cambia; nada más en el repo importa el subpath del paquete. S9, T5 y CA9 de la spec/plan actualizados.
- L7 (2026-12-19, T2 verificada, S1): `packages/vanilla-spa-core/package.json` suma `"test": "node --test 'test/*.test.js'"` (sin `--experimental-test-module-mocks`) y `devDependencies.jsdom: ^31.2.0`; el manifiesto sigue en `0.0.0` y `private: true` (eso es T5). `package.json` de la raíz encadena el sexto filtro `pnpm --filter @antonydevtech/vanilla-spa-core test` y actualiza `scriptsDoc.test`. `pnpm-lock.yaml`: el importer `packages/vanilla-spa-core` gana `devDependencies.jsdom` (versión 31.2.0 ya resuelta para `jquery-spa-core`; no entra ningún paquete nuevo).

Archivos nuevos de la infraestructura: `test/helpers/dom.js` (puente JSDOM sin jQuery; no pisa `fetch`, `AbortController` ni `DOMException` de Node — se dejan los de Node para que el `AbortSignal` del `fetch` de Node y el `instanceof DOMException` del motor funcionen), `test/helpers/http-server.js` (servidor estático de `test/fixtures/` en `127.0.0.1:0`, `holdNextResponse(pathname)` con `{ requested, release }` sin timers, `close()` que libera retenciones), `test/helpers/spa.js` (`FIXTURE_ROUTE_MODULES_BASE`, `mountSpa(options)` que llama `spaLoaderContentHtml` desde `../../src/start.js`, `waitForSpaEvent(name)`), fixtures `view-a.html`, `view-b.html` y `components/layout.html`, y `test/smoke.test.js`.

Evidencia observada (corrida del padre, no sólo del worker): `pnpm --filter @antonydevtech/vanilla-spa-core test` → **4 tests, 4 pass, 0 fail** (~0,54 s; `smoke.test.js`: globals del DOM y `cleanupDom`; `fetch` de Node contra el servidor de fixtures; aborto con `AbortError instanceof DOMException`; compuerta `holdNextResponse` sin timers). `pnpm test` de la raíz → **56 tests, 0 fallos** (api 11, spa-server 4, spa-build 5, dev-logger 20, jquery-spa-core 12, vanilla-spa-core 4). `pnpm typecheck` → 1296 errores, el baseline documentado en `AGENTS.md`; ninguno en `packages/vanilla-spa-core/test/**`. `git diff` vacío sobre `packages/vanilla-spa-core/src` y `types`.

Nota para T3/T4: `FIXTURE_ROUTE_MODULES_BASE` apunta a `test/fixtures/routes`, que se crea en T3; `view-a.html` referencia `./asset.svg` (no existe el archivo: A4 sólo afirma la reescritura del atributo, no una descarga de imagen). Desvío de proceso: T2 se delegó a `gentle-ai-worker` por la regla de context backstop, no por la regla de Writer; el `RED` de T2 no aplica porque es infraestructura sin cambio de comportamiento (la suite de humo es el entregable).
- L8 (2026-12-19, T3 verificada, S2–S3): suite de caracterización A1–A3 en `test/start.test.js` (4 tests: A1 ×2, A2 ×2) y `test/route-contract.test.js` (3 tests: A3 ×3). Fixtures nuevos en `test/fixtures/routes/`: `route-a.js` (export único `routeA`), `route-b.js` (`firstExport`/`secondExport`: prueba que gana el primer export), `route-404.js` (`id: '404NotFoundPage'`, `path: '404'`), `route-broken.js` (lanza en su evaluación de nivel superior), más `view-404.html` y `fixture-globals.d.ts` (declara `__FIXTURE_BASE__`, `__loadedRouteModules`, `__brokenRouteImports`). `test/helpers/spa.js` suma `createSpaDom({ url })` (layout `#layoutHeader`/`#layoutMain`/`#layoutFooter`) y `trackHistoryReplaceState(t)`.

Evidencia observada (corrida del padre): `pnpm --filter @antonydevtech/vanilla-spa-core test` → **11 tests, 11 pass, 0 fail** (smoke 4 + start 4 + route-contract 3). `pnpm test` raíz → **63 tests, 0 fallos** (api 11, spa-server 4, spa-build 5, dev-logger 20, jquery-spa-core 12, vanilla-spa-core 11). `pnpm typecheck` → 1296 (baseline), 0 en `packages/vanilla-spa-core/test/**`. Diff vacío en `src/` y `types/`.

Lo que fijan los tests (evidencia del motor): `spa-loader-content-html.js:312` arma `${routeModulesBase}/${file}.js` (observado por `import.meta.url` en `__loadedRouteModules`); `:318` toma `Object.values(module)[0]` (gana `firstExport`); `:298` emite el warn `Módulo de ruta previamente roto`; el primer import roto emite `Error importando módulo de ruta` y en la segunda navegación no se repite.

**Desvío A2 (test corregido, motor intacto).** Con una ruta desconocida en `init`, el motor hace `history.replaceState({ id: null, path: initialPath }, '', initialPath)` (`spa-loader-content-html.js:2436`) después de `await loadNotFoundRoute('init')`: **confirma la URL desconocida, no la reescribe a `/404`**. Observado con `base: ''` y URL `…/no-existe`: `location.pathname === '/no-existe'` y `history.state === { id: null, path: '/no-existe' }`. El test afirma ese valor real y A2 de la spec quedó precisado.

**Hallazgo para T4.** Con una entrada del manifiesto cuyo módulo falla (entry encontrado, `file` roto), `init` termina en `location.pathname === '/404'` y `history.state === {"id":"404NotFoundPage","path":"/404","routeFile":"route-broken","favicon":null}` (`spa-loader-content-html.js:2396-2412` usa `buildPathname(route.path || entry.path)` con la 404 recién cargada y el `file` roto). No se fijó en T3 para no pisar la caracterización de historial de T4 (A7); anotado para afirmarlo allí.
- L9 (2026-12-19, T4 verificada, S4–S8; **20a cerrada**): `test/navigation.test.js` con **14 tests** (A4 ×2, A5 ×2, A6, A7 ×3, A8 ×2, A9 ×2, A10 ×2). Helpers: `trackHistory(t)` en `test/helpers/spa.js` (espía `pushState`/`replaceState` conservando el efecto, con `waitPush`/`waitReplace`). Fixtures: `route-missing.js` (vista que el servidor responde 404), `route-dead-network.js` (vista en puerto loopback cerrado — sin red externa), `route-components.js` (`#layoutFooter: undefined`), `route-failing.js` (getter de `components` que lanza: camino real de fallo de primera ruta); `view-a.html` suma `srcset`/`poster`, un `<script>` inline inerte y enlaces con `data-id`; `fixture-globals.d.ts` declara `__DEAD_FIXTURE_BASE__` y `__fixtureInlineScriptRan`.

Evidencia observada (corrida del padre): `pnpm --filter @antonydevtech/vanilla-spa-core test` → **25 tests, 25 pass, 0 fail** (smoke 4, start 4, route-contract 3, navigation 14). `pnpm test` raíz → **77 tests, 0 fallos** (api 11, spa-server 4, spa-build 5, dev-logger 20, jquery-spa-core 12, vanilla-spa-core 25). `pnpm typecheck` → 1296 (baseline), 0 en `packages/vanilla-spa-core`. Diff vacío en `src/` y `types/`. S8 cumplido: los 11 tests previos siguen verdes y ningún archivo de producción cambió en toda 20a.

Lo que fijan los tests (observado en el motor, sin editar `src/`):
- **A4:** URLs reescritas por `rewriteNodeAssetUrls` (`spa-loader-content-html.js:446`) devuelven `pathname + search + hash`, no URL absoluta: `./asset.svg` → `/asset.svg`, `../view-b.html` → `/view-b.html`, `./poster.jpg` → `/poster.jpg`, `srcset` → `/asset-1x.svg 1x, /asset-2x.svg 2x`. Los `<script>` del HTML inyectado no se ejecutan al parsearlo (`__fixtureInlineScriptRan` sin definir).
- **A5:** HTTP 404 pinta `HTTP 404 Not Found — No se pudo cargar el contenido.`; red caída pinta `Error de red: no se pudo conectar con <url>.`; ninguna rechaza.
- **A6:** el motor relanza el `AbortError` desde `fetchHtmlContent` (sin fragmento de error ni log `❌ Error al cargar`), registra `⏭️ Navegación abortada por una nueva navegación: route-b-first` (`:2043`), no emite `spa:route-load-error` y gana la última.
- **A7:** `pushState` (`:1189`) publica `{ id, path, routeFile, favicon }`, con `routeFile: manifestEntry?.file || null` buscando la entrada por el **id de la ruta** (`:1184`): con la entrada `id: 'route-b'` y el módulo exportando `id: 'route-b-first'`, el state es `{ id: 'route-b-first', path: '/vista-b', routeFile: null, favicon: null }`. `popstate` nunca hace push. El hallazgo de T3 quedó confirmado: módulo roto → `pathname === '/404'`, `history.state === { id: '404NotFoundPage', path: '/404', routeFile: 'route-broken', favicon: null }`, un solo `replaceState`.
- **A8:** `spa:route-loaded` con `{ route: { id, path } }`; `spa:first-route-loaded` exactamente una vez por sesión; `spa:route-load-error` con `{ id, path, source, message }` y además emite `spa:first-route-loaded` si la primera ruta falló.
- **A9:** entrada `components` con URL `undefined` oculta y vacía el contenedor; ruta sin elemento navbar pinta la vista y avisa sin romper.
- **A10:** sin ruta 404 en el manifiesto, `log.error('No existe ruta 404 configurada (source: init).')` (`:2092`) y no rompe; con la ruta 404 presente pinta la vista 404.

Desvíos respecto de la spec (test ajustado al motor real, motor intacto; A4, A7 y A10 de la spec quedaron precisados): A10 usa nivel `error` (no `warn`) y emite el mensaje exacto; A4 devuelve `pathname + search + hash`.
- L10 (2026-12-19, T5 verificada, S9–S10 parcial): motor movido a `packages/vanilla-spa-core/src/plugins/spa-loader-content-html/v6/spa-loader-content-html.js` (el worker usó `mv` sin staging: `git status` lo muestra como `D` + `??`; al commitear, `git add -A packages/vanilla-spa-core/src` lo registra como rename). Diff del archivo movido contra `HEAD`: sólo líneas 2–4 (banner con la nueva ruta), línea 9 (`/// <reference path="../../../../types/vanilla-spa-core-options.d.js" />`) y línea 19 (`version: '6.0.0'`); las 2448 líneas restantes idénticas. `src/start.js` importa `'./plugins/spa-loader-content-html/v6/spa-loader-content-html.js'`.

Metadata en `packages/vanilla-spa-core/package.json`: `version: 0.1.0`, sin `private` ni `engines`, `files: ["src","types","README.md","LICENSE"]`, `publishConfig.access: public`, `repository.directory: packages/vanilla-spa-core`, `author`, `keywords`, `description` v6, `exports["./spa-loader-content-html.js"]` → `./src/plugins/spa-loader-content-html/v6/spa-loader-content-html.js` (el specifier público no cambia); conserva las otras tres entradas, `scripts.test`, `dependencies` y `devDependencies`. `LICENSE` ISC nuevo, idéntico byte a byte al de `jquery-spa-core`. `README.md` de consumidor nuevo (servir `src/`, import maps, `start({ initSpa })` vs `start(options)`, opciones, manifiesto/módulo de ruta, `components`, eventos, errores, 404).

Docs y demo: `AGENTS.md` y `README.md` suman `vanilla-spa-core` a los paquetes compartidos y publicables (y a la descripción de `pnpm test`); `references/docs/como-hacer-una-release.md` sólo suma la referencia a `specs/20` porque no enumera paquetes publicables. `src/routes/route-vanilla-spa-core-page.js:54` `urlInput` → `${vanillaSpaCoreSrc}/plugins/spa-loader-content-html/v6/spa-loader-content-html.js`; el HTML Shiki generado sigue siendo el viejo hasta T6 (`pnpm code-highlight`, que requiere `pnpm refresh` y no se corrió en T5 para no vaciar `src/markdown-shiki/`).

Evidencia observada (corrida del padre): `pnpm --filter @antonydevtech/vanilla-spa-core test` → **25 tests, 25 pass**. `pnpm test` raíz → **77 tests, 0 fallos**. `node --input-type=module -e "await import('@antonydevtech/vanilla-spa-core/spa-loader-content-html.js')"` desde la raíz → exporta `spaLoaderContentHtml` y resuelve a `…/src/plugins/spa-loader-content-html/v6/spa-loader-content-html.js`; `.`/`./start.js` exportan `spaLoaderContentHtml` y `start`. `grep -rn v5 packages/vanilla-spa-core` → sin resultados. No se corrió ningún gulp (no se escribió en `app/`): la copia recursiva está verificada por `packages/spa-build/src/build-paths.js:237-245` (`publish: packages/vanilla-spa-core/src/**/*`, destino `app/framework/vanilla-spa-core`) y `create-gulp-tasks.js:703-711`.

Pendiente T6: tarball auditado y `publish --dry-run --no-git-checks`, instalación del tarball fuera del repo con smoke `SPA_ENGINE=vanilla`, copia a `app/` (refresh/build), los 14 textos del demo `v5`→`v6` y `pnpm code-highlight` (CA4, CA5, CA7).
