# Plan — Caracterización y publicación de `@antonydevtech/vanilla-spa-core@0.1.0`

> Estado: pendiente (2026-12-19)
> Spec: `specs/20-publicacion-vanilla-spa-core.md`
> Rama: `feat/vanilla-spa-core-publicacion-npm`

## Contexto

- `packages/vanilla-spa-core/` son dos archivos: `src/start.js` (43 líneas) y `src/spa-loader-content-html.js` (2450 líneas), más `types/` (4 archivos) y `test/` (`server.js` en el puerto fijo `4173` + `fixture/`). No hay `*.test.js`.
- Dependencia única: `@antonydevtech/dev-logger` (`workspace:*`). Sin vendors ni assets: el tarball es chico.
- Hoy el motor está plano en `src/spa-loader-content-html.js`; `jquery-spa-core` usa `src/start.js` + `src/plugins/<plugin>/v6/<archivo>.js`. La publicación lo lleva a esa convención en T5: la generación queda en la ruta.
- `package.json` hoy: `version: 0.0.0`, `private: true`, `engines: node >=24`, `exports` con cuatro entradas (`./package.json`, `.`, `./start.js`, `./spa-loader-content-html.js`), sin `files`, `scripts`, `publishConfig`, `repository`, `author`, `keywords`. No hay `LICENSE` ni `README.md`.
- `start(options)`: si `options.initSpa` es función la invoca y sale; si no, llama a `spaLoaderContentHtml(options)`.
- El motor: `settings = { routeManifest: [], routeModulesBase: '', base: '', ...options }`; ruta por `import(`${routeModulesBase}/${file}.js`)` y primer export (`Object.values(mod)[0]`); módulo roto en `brokenRouteModules`; `fetch(url, { signal })` + `DOMParser` sobre documento inerte + `document.importNode` a `DocumentFragment`; URLs relativas reescritas contra la URL de origen; navegación nueva con `AbortController`; `pushState` sólo en `click`, `replaceState` en `init`, nunca en `popstate`; eventos `spa:route-loaded`, `spa:first-route-loaded` (guardado por `window.__spaFirstRouteLoaded`) y `spa:route-load-error`.
- El logger de `spa-loader-content-html.js` declara `scope: 'vanilla-spa-core/spa-loader-content-html'` y `version: '5.0.0'`.
- Los tests del repo usan `node:test` + `node:assert/strict`, banner de archivo y JSDoc en español. `pnpm test` de la raíz encadena api, spa-server, spa-build, dev-logger y jquery-spa-core; este paquete entra sexto.
- `jsdom` ya está en el lockfile como `devDependency` de `packages/jquery-spa-core` (SPEC 18). Declararlo acá no agrega ningún paquete nuevo al repo.
- Textos del demo que dicen `v5`: 7 ESM (`src/scripts/pages/stack/*-page.esm.js`: `PLUGIN_VERSION = '5'`) y 7 CJS (`.../*-page.cjs.js`: `PLUGIN = 'spa-loader-content-html.js v5 · jquery.spa-with-method-load-from-jquery v6.0'`). `src/markdown-shiki/` se regenera con `pnpm code-highlight`, no se edita a mano.

## Decisión

- **`jsdom` como `devDependency` del paquete**, ya presente en el lockfile por la SPEC 18. No viaja en el tarball ni toca el runtime.
- **HTTP real** con `node:http` en `127.0.0.1:0`; los `fetch` del motor pegan contra el servidor de fixtures.
- **`file://`** como `routeModulesBase` para los módulos de ruta: `import()` nativo, sin servidor ni mock.
- **Sin `mock.module`**: el motor vanilla no tiene ramas de import de loaders. El script queda `node --test 'test/*.test.js'`.
- **`test/server.js` y `test/fixture/` se conservan** como fixtures manuales; los tests nuevos usan su propio servidor efímero.
- **La publicación real la hace el dueño.** El agente deja tarball auditado, dry-run verde e instalación verificada fuera del repo.

## Estructura

```text
packages/vanilla-spa-core/
├── package.json                     # 0.1.0, sin private ni engines, files, publishConfig, repository,
│                                    # author, keywords, "test": "node --test 'test/*.test.js'",
│                                    # + devDependencies.jsdom
├── LICENSE                          # ISC
├── README.md                        # consumidor
├── src/
│   ├── start.js                     # import relativo a plugins/…/v6/…
│   └── plugins/spa-loader-content-html/v6/spa-loader-content-html.js   # logger version: '6.0.0'
├── types/                           # sin cambios (4 archivos)
└── test/
    ├── server.js                    # se conserva (fixture manual, :4173, SPEC 06)
    ├── fixture/                     # se conserva (index.html, main.js, spa.js, routes/route-manifest.js)
    ├── fixtures/                    # nuevo: datos de la suite
    │   ├── view-a.html              # vista que descarga el motor por fetch
    │   ├── view-b.html              # segunda vista (navegación)
    │   ├── components/
    │   │   └── layout.html          # fragmento de componente
    │   └── routes/
    │       ├── route-a.js           # primer export = ruta
    │       ├── route-b.js           # segundo export presente: gana el primero
    │       ├── route-broken.js      # import que lanza
    │       └── route-components.js  # ruta con componente de URL ausente/falsa (A9)
    ├── helpers/
    │   ├── dom.js                   # JSDOM + globals (window, document, history, CustomEvent, DOMParser, fetch)
    │   ├── http-server.js           # servidor estático en 127.0.0.1:0 + holdNextResponse()
    │   └── spa.js                   # montaje limpio del motor sobre un fixture
    ├── smoke.test.js                # DOM y fetch de humo
    ├── start.test.js                # A1–A2
    ├── route-contract.test.js       # A3
    ├── navigation.test.js           # A4–A10
    └── fixture-globals.d.ts         # sólo si typecheck lo pide, como en jquery-spa-core
```

Notas de nombres: `test/fixture/` (manual, documentado en la SPEC 06) y `test/fixtures/` (suite) conviven, igual que el plural de `jquery-spa-core`; el helper HTTP resuelve `../fixtures/` y `server.js` sigue apuntando a `test/fixture/`. `lab-window.d.ts` no hace falta: era específico del global jQuery.

## Pasos

**T1 — Spec, plan, ODD y rama.** Crear la rama `feat/vanilla-spa-core-publicacion-npm` desde `main`, escribir `specs/20-publicacion-vanilla-spa-core.md`, este plan y `odd/tasks/20-publicacion-vanilla-spa-core.md`, y espejar las tareas en Engram (`odd/20-publicacion-vanilla-spa-core/tasks`). Verificación: los tres documentos existen y la rama está activa.

**T2 — Infraestructura (S1).** Agregar `jsdom` a `devDependencies`, `"test": "node --test 'test/*.test.js'"` a `scripts` y el filtro del paquete a la cadena `test` de la raíz (más su entrada en `scriptsDoc` si cambia el texto). Escribir las vistas `test/fixtures/view-a.html` y `view-b.html`, el fragmento `components/layout.html`, los `test/helpers/dom.js` (JSDOM + globals, `fetch` de Node, restauración), `http-server.js` (escucha en `127.0.0.1:0`, `baseUrl`, `holdNextResponse()`, cierre en `after()`), `spa.js` y el `test/smoke.test.js`. Verificación: `pnpm --filter @antonydevtech/vanilla-spa-core test` verde con 1 test y `pnpm test` de la raíz incluye el filtro.

**T3 — Arranque, manifiesto y contrato de ruta (A1–A3).** `start.test.js`: `initSpa` no hace `fetch` ni toca el DOM; sin `initSpa` y con `spaLoaderContentHtml(options)` pinta la ruta del manifest; ruta desconocida en `init` → ruta 404 + `replaceState`. `route-contract.test.js`: URL del módulo, primer export, módulo roto sin reintento. Verificación: los tests de A1–A3 verdes.

**T4 — Carga, errores, aborto, historial, eventos, componentes y 404 (A4–A10).** `navigation.test.js`: documento inerte durante la descarga y `importNode` al final, reescritura de URLs relativas, mensaje de HTTP no-ok y de error de red, `AbortError` que propaga con navegación encimada, `pushState`/`replaceState`/`popstate`, los tres eventos `spa:*`, `components` con URL ausente, navbar ausente y `loadNotFoundRoute` sin ruta 404. Cierre de 20a: suite completa verde, `pnpm test` de la raíz verde, `pnpm typecheck` sin errores nuevos y `packages/vanilla-spa-core/src` sin cambios salvo que un test contradiga el código (se corrige el test y se anota). Verificación: los diez tests verdes y `git diff --stat` vacío sobre `src/`.

**T5 — Generación v6 y publicación (S9–S10).** Mover el motor con `git mv` a `src/plugins/spa-loader-content-html/v6/spa-loader-content-html.js` y ajustar los cuatro puntos: `exports["./spa-loader-content-html.js"]` del `package.json` (el specifier público no cambia), el import de `src/start.js:12`, el `/// <reference>` y el banner del loader (pasan a `../../../../types/`), y el `urlInput` de Shiki en `src/routes/route-vanilla-spa-core-page.js:54`. Logger del loader a `version: '6.0.0'`. Metadata en `package.json` según el contrato de la spec, `LICENSE` ISC y `README.md` de consumidor (mismo criterio que `jquery-spa-core`). Sumar `@antonydevtech/vanilla-spa-core` a los docs que enumeran publicables (`AGENTS.md`, `README.md`) y a la guía de release si lista paquetes. Verificación: `pnpm test` verde, `pnpm build` con `SPA_ENGINE=vanilla` copia el árbol a `app/framework/vanilla-spa-core/plugins/…` y census de `v5` en `packages/vanilla-spa-core` sin resultados.

**T6 — Tarball, instalación y textos del demo (S9–S10).** `pnpm pack --filter @antonydevtech/vanilla-spa-core` y mover el `.tgz` fuera del repo (pnpm lo escribe en el CWD); auditar con `tar -tzf` (sin `test/`, sin `node_modules/`, `dist/` no existe, con `README.md`, `LICENSE`, `src/` y `types/`; el rango de `dev-logger` reescrito). `publish --dry-run --no-git-checks --access public`. Instalar el tarball en un directorio temporal fuera del repo y correr el smoke con `SPA_ENGINE=vanilla`. Al final, los 14 textos de estado del demo de `v5` a `v6`, `pnpm refresh` y `pnpm code-highlight`, y el census final de `v5`. Verificación: tarball auditado, dry-run con destino correcto, smoke manual y `pnpm test` de la raíz verde.

## Verificación

```bash
pnpm --filter @antonydevtech/vanilla-spa-core test
pnpm test
pnpm typecheck
pnpm pack --filter @antonydevtech/vanilla-spa-core && tar -tzf antonydevtech-vanilla-spa-core-0.1.0.tgz
pnpm --filter @antonydevtech/vanilla-spa-core publish --dry-run --no-git-checks --access public
SPA_ENGINE=vanilla pnpm dev
```

En el smoke manual: home, una demo, back/forward y una URL inexistente. Además, con `SPA_ENGINE=jquery` el demo debe seguir arrancando igual.

## Riesgos

- **Fidelidad del DOM.** jsdom no trae View Transitions; el motor las consulta de forma defensiva. Si cae por una API ausente, se completa el entorno del test, no se parchea el motor.
- **`fetch` relativo.** El `fetch` de Node no resuelve URLs relativas; el motor arma las suyas con `base` y los tests usan las absolutas del servidor de fixtures.
- **Carreras.** Toda espera va sobre eventos (`spa:route-loaded`, `spa:route-load-error`) y promesas; `setTimeout` en un test de fases es una bomba de tiempo.
- **Puertos.** `127.0.0.1:0` y cierre en `after()`; el `4173` de `test/server.js` no se usa.
- **`workspace:*`.** Verificar que pnpm reescriba el rango de `dev-logger` a la versión pública en el tarball.
- **Shiki depende de `app/`.** `pnpm code-highlight` lee desde `app/`: correr `pnpm refresh` antes de regenerar.
- **`publish --dry-run` con árbol sucio** aborta con `ERR_PNPM_GIT_UNCLEAN` (pnpm 11): usar `--no-git-checks` para el dry-run; el dry-run literal sobre árbol limpio se re-ejecuta tras el commit del dueño.

## Evidencia de cierre

Se anota en `odd/tasks/20-publicacion-vanilla-spa-core.md` con el conteo de tests, el resultado de `pnpm test` y `pnpm typecheck`, el tarball auditado, el dry-run, la instalación fuera del repo y el nombre del commit que el dueño revisa.
