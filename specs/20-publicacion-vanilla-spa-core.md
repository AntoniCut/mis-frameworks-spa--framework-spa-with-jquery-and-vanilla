# SPEC 20 — Caracterización y publicación de `@antonydevtech/vanilla-spa-core@0.1.0`

> **Estado:** Implementada
> **Depende de:** SPEC 06 (`specs/06-vanilla-spa-core.md`); patrón espejo de la SPEC 18 (`specs/18-caracterizacion-jquery-spa-core.md`) y la SPEC 19 (`specs/19-publicacion-jquery-spa-core.md`)
> **Referencia:** `references/plan/20-publicacion-vanilla-spa-core.md`
> **Fecha:** 2026-12-19
> **Objetivo:** Congelar con tests el comportamiento observable de `spa-loader-content-html.js` y publicar `@antonydevtech/vanilla-spa-core@0.1.0` con el motor en la generación **v6**.

## Por qué existe

`packages/vanilla-spa-core/` es el par vanilla del motor que ya se publicó (`jquery-spa-core@0.1.0`): `src/start.js` (43 líneas) y `src/spa-loader-content-html.js` (2450 líneas), con una única dependencia (`@antonydevtech/dev-logger`) y sin vendors. No tiene un solo test: `test/` guarda un servidor de fixtures manual (`server.js`, puerto fijo `4173`) y su `fixture/`, pero no hay `*.test.js` ni script `test`. El manifiesto sigue con `private: true` y `version: 0.0.0`, no hay `LICENSE` ni `README.md`, y el logger se declara con `version: '5.0.0'`.

Publicar sin red de tests repetiría el error que la SPEC 18 vino a evitar: el modo de falla del motor es una vista que no carga, en el navegador, a mano. Además queda un cabo suelto acordado el 2026-12-13: los textos del demo nombran este motor como `spa-loader-content-html.js v5` y tienen que pasar a `v6` cuando se publique el paquete.

Esta spec tiene dos unidades, en este orden:

- **20a — caracterización:** tests que congelan lo que hay. No corrige nada.
- **20b — publicación:** generación v6, metadata npm, `LICENSE`, README, tarball auditado, instalación fuera del repo y textos del demo.

## Alcance

**Entra (20a):**

- Infraestructura de test del paquete: `node:test`, DOM de `jsdom` (ya en el lockfile por la SPEC 18) como `devDependency` del paquete, script `test` propio y el paquete sumado a la cadena de `pnpm test` de la raíz.
- Arranque: `start({ initSpa })` contra el arranque directo del motor, y `spaLoaderContentHtml(options)` invocable como entry alternativo.
- Manifiesto de rutas, `base` y ruta 404.
- Contrato de ruta: `import(`${routeModulesBase}/${file}.js`)`, primer export como ruta, módulo roto que no se reintenta.
- Carga de HTML: `fetch` con `AbortSignal`, parseo con `DOMParser` sobre documento inerte, `DocumentFragment` con `document.importNode` y reescritura de URLs relativas contra la URL de origen.
- Errores: HTTP no-ok y error de red pintados en el contenedor sin rechazar; `AbortError` que propaga; navegación nueva que aborta la anterior.
- Historial: `pushState` sólo desde `click`, `replaceState` desde `init`, `popstate` nunca hace push.
- Eventos `spa:route-loaded`, `spa:first-route-loaded` (una vez por sesión) y `spa:route-load-error`.
- Componentes: `components` con URL ausente/`undefined` oculta y vacía el contenedor; navbar ausente que no rompe la vista.

**Entra (20b):**

- Reubicación a la convención de generación de `jquery-spa-core`: `src/spa-loader-content-html.js` → `src/plugins/spa-loader-content-html/v6/spa-loader-content-html.js`.
- Generación v6: `version: '6.0.0'` en el logger de `spa-loader-content-html.js` y en los textos del demo que hoy dicen `v5`.
- Metadata npm: `version: 0.1.0`, `private` fuera, `files`, `publishConfig.access`, `repository` con `directory`, `author`, `keywords`; `engines` fuera (es un paquete de navegador y `node >=24` es un resto del monorepo, igual que en `jquery-spa-core`).
- `LICENSE` (ISC) y `README.md` de consumidor, con el mismo criterio que `jquery-spa-core`.
- `pnpm pack` + auditoría del tarball + `publish --dry-run --no-git-checks` + instalación del tarball en un directorio temporal fuera del repo con smoke de `SPA_ENGINE=vanilla`.
- Los textos de estado del demo que dicen `v5` pasan a `v6`, y `pnpm code-highlight` regenera el HTML resaltado afectado.
- Los documentos vigentes que enumeran los paquetes publicables (`AGENTS.md`, `README.md`) suman `@antonydevtech/vanilla-spa-core`.

**Fuera de alcance:**

- Corregir comportamiento o bugs del motor. Si un test destapa un defecto, se caracteriza y se anota como hallazgo.
- La publicación real en npm: la ejecuta el dueño (credenciales y 2FA) o la pide explícitamente. Acá quedan el tarball auditado y el dry-run verdes.
- `spa-loading-effect`, `spa-server`, `spa-build` y cualquier otro paquete.
- `src/` fuera de los textos de demo y del HTML Shiki regenerado.

## Contrato

### Versión y generación

| Eje | Valor | Qué significa |
|---|---|---|
| Versión npm del paquete | `0.1.0` | Igual que `jquery-spa-core@0.1.0`: pre-1.0. `0.1.x` = fix · `0.2.0` = cambio con posible ruptura · `1.0.0` = API declarada estable |
| Generación del motor | `v6` | El `version` del logger pasa de `'5.0.0'` a `'6.0.0'` y los textos del demo dicen `v6`. Es la misma frontera con los proyectos internos v1–v5 que se decidió para `jquery-spa-core` |

### Estructura del paquete

```text
packages/vanilla-spa-core/
├── src/
│   ├── start.js
│   └── plugins/spa-loader-content-html/v6/spa-loader-content-html.js
├── types/                 # sin cambios, en la raíz del paquete
├── test/
├── package.json
├── LICENSE
└── README.md
```

El plugin vive en `src/plugins/spa-loader-content-html/v6/`, igual que `src/plugins/spa-with-method-load-from-jquery/v6/` en `jquery-spa-core`: la generación queda en la ruta, no sólo en el logger. El movimiento toca cuatro puntos, ninguno público:

| Punto | Hoy | Pasa a |
|---|---|---|
| `package.json` → `exports["./spa-loader-content-html.js"]` | `./src/spa-loader-content-html.js` | `./src/plugins/spa-loader-content-html/v6/spa-loader-content-html.js` (el specifier público no cambia) |
| `src/start.js:12` | `import … from './spa-loader-content-html.js'` | `'./plugins/spa-loader-content-html/v6/spa-loader-content-html.js'` |
| loader: `/// <reference>` y banner | `../types/…` | `../../../../types/…` |
| `src/routes/route-vanilla-spa-core-page.js:54` (`urlInput` de Shiki) | `${vanillaSpaCoreSrc}/spa-loader-content-html.js` | `${vanillaSpaCoreSrc}/plugins/spa-loader-content-html/v6/spa-loader-content-html.js` |

`copyFrameworkVanillaSpaCore` copia `packages/vanilla-spa-core/src/**/*` de forma recursiva (`packages/spa-build/src/build-paths.js:243`), así que el árbol llega igual a `app/framework/vanilla-spa-core/`; el import map de prefijo (`index.html:147`) no cambia y `start.js` importa con ruta relativa. El demo no usa el subpath `@antonydevtech/vanilla-spa-core/spa-loader-content-html.js` (importa `.` → `start.js`), pero el export se conserva por ser API pública.

### Infraestructura de test

`node:test` no trae DOM y el motor usa `DOMParser`, `document`, `history`, `CustomEvent` y `fetch`. Espejo de la SPEC 18:

| Opción | Qué implica | Veredicto |
|---|---|---|
| `jsdom` como `devDependency` del paquete | Ya está en el lockfile como `devDependency` de `packages/jquery-spa-core`: **no entra ningún paquete nuevo al repo**, no viaja en el tarball, y el DOM es el mismo con el que se probó el motor jQuery | **Recomendada** |
| `happy-dom` | Otra dependencia nueva en el repo | descartada |
| Stub de DOM escrito a mano | Reimplementar medio navegador | descartada |

- **Fixture HTTP:** un servidor `node:http` en `127.0.0.1:0` sirve vistas HTML, componentes y módulos de ruta. Los `fetch` del motor se piden contra ese servidor real. El `test/server.js` actual (puerto fijo `4173`) y `test/fixture/` quedan **como están**, para el demo manual; los tests no los usan.
- **Módulos de ruta:** `routeModulesBase` apunta a un `file://` de `test/fixtures/routes`. `import()` de Node lo resuelve sin servidor.
- **`fetch`:** jsdom no implementa `fetch`; se inyecta el `fetch` global de Node y las URLs del test son absolutas contra el servidor de fixtures (el motor arma las suyas con `base`).
- **Sin `mock.module`:** el motor vanilla no tiene ramas de import de loaders que mockear. Un módulo que lanza al importar cubre el camino roto.

### Qué se afirma (A1–A10)

- **A1** `start({ initSpa })` invoca el callback, **no** hace `fetch` y no toca el DOM; `start(options)` sin `initSpa` y `spaLoaderContentHtml(options)` inicializan el motor y pintan la ruta del manifest.
- **A2** La ruta inicial se resuelve desde `routeManifest` por `path`; una ruta desconocida en `init` carga la ruta 404 y confirma la URL actual con un único `replaceState({ id: null, path: <pathname> }, '', <pathname>)` — **no** la reescribe a `/404` (verificado en T3, log L8 del ODD).
- **A3** Una ruta con `file: 'x'` importa `${routeModulesBase}/x.js` y toma el **primer export** (`Object.values(mod)[0]`); un módulo que falla al importar entrega el 404/error y no se reintenta en una segunda navegación.
- **A4** El HTML se descarga con `fetch`, se parsea sobre un documento inerte (`DOMParser`) y entra al documento vivo recién como `DocumentFragment`; las URLs relativas de `src`/`href`/`poster`/`srcset` se reescriben resolviéndolas contra la URL de origen y quedándose con `pathname + search + hash` (`./asset.svg` → `/asset.svg`); los `<script>` del HTML inyectado no se ejecutan al parsearlo. El DOM vivo no cambia durante la descarga.
- **A5** Un HTTP no-ok pinta `HTTP <status> <statusText> — No se pudo cargar el contenido.` en el contenedor y **no rechaza**; un error de red pinta `Error de red: no se pudo conectar con <url>.`; ninguno lanza.
- **A6** Una navegación nueva **aborta** la anterior (`AbortController`): el `AbortError` propaga y no pinta error; gana la última.
- **A7** `source === 'click'` hace `history.pushState` (state `{ id, path, routeFile, favicon }`, con `routeFile` buscado por el id de la ruta); `init` hace `replaceState`; `popstate` nunca hace push.
- **A8** `spa:route-loaded` lleva `{route:{id,path}}`; `spa:first-route-loaded` se emite **una sola vez** por sesión (`window.__spaFirstRouteLoaded`); `spa:route-load-error` lleva `{id,path,source,message}` y además emite `spa:first-route-loaded` si la primera ruta falló.
- **A9** Un `components` con URL ausente/`undefined` oculta y vacía su contenedor; un navbar ausente no rompe la vista de la ruta.
- **A10** `loadNotFoundRoute` sin ruta 404 en el manifest registra el error `No existe ruta 404 configurada (source: init).` y no rompe; con la ruta 404 presente pinta la vista 404.

Como en la SPEC 18, cada test es una afirmación sobre el comportamiento actual: si un test contradice el código real, se corrige el test y se documenta la diferencia en el ODD; no se edita el motor para "hacerlo pasar".

### Metadata y tarball

```json
{
    "version": "0.1.0",
    "files": ["src", "types", "README.md", "LICENSE"],
    "publishConfig": { "access": "public" },
    "repository": {
        "type": "git",
        "url": "git+https://github.com/AntoniCut/mis-frameworks-spa--framework-spa-with-jquery-and-vanilla.git",
        "directory": "packages/vanilla-spa-core"
    }
}
```

- `private` fuera (hoy `true`) y `version: 0.1.0` (hoy `0.0.0`).
- `engines` fuera (hoy `node >=24.0.0`): es un paquete de navegador, igual que `jquery-spa-core`.
- `files` deja afuera `test/` (servidor de fixtures y su `fixture/`), `node_modules/` y `.tgz` sueltos.
- `exports` se conserva con las cuatro entradas actuales: `./package.json`, `.`, `./start.js`, `./spa-loader-content-html.js`.
- `@antonydevtech/dev-logger: workspace:*` lo reescribe pnpm al empaquetar; el tarball debe llevar el rango real y `dev-logger@0.1.1` ya está publicado.
- `LICENSE` ISC en el directorio del paquete, igual que `dev-logger` y `jquery-spa-core`.
- Sin vendors ni assets: el tarball son dos archivos de código, cuatro de tipos, README y LICENSE (decenas de KB, no MB).

## Plan de implementación

Seis tareas, detalladas en `references/plan/20-publicacion-vanilla-spa-core.md`:

1. Spec, plan, ODD y rama.
2. Infraestructura de test: `jsdom`, script `test`, cadena de la raíz, helpers y fixtures.
3. Tests de arranque, manifiesto y contrato de ruta (A1–A3).
4. Tests de carga, errores, aborto, historial, eventos, componentes y 404 (A4–A10), con el cierre de 20a.
5. Generación v6, metadata, `LICENSE`, README y docs publicables (20b).
6. Tarball auditado, dry-run, instalación fuera del repo, textos del demo a v6 con Shiki regenerado y cierre.

## Criterios de aceptación

- **CA1** `pnpm --filter @antonydevtech/vanilla-spa-core test` corre verde, sin red externa y sin puertos fijos.
- **CA2** `pnpm test` de la raíz sigue verde y ahora incluye el paquete.
- **CA3** En 20a ningún archivo de `packages/vanilla-spa-core/src` cambia de comportamiento; en 20b sólo cambia la versión del logger a `6.0.0`. Si un test contradice el código, se corrige el test y se documenta.
- **CA4** `pnpm pack` produce un tarball sin `test/`, sin `node_modules/` y sin `.tgz` sueltos; `publish --dry-run --no-git-checks` responde el destino correcto.
- **CA5** El tarball instalado en un directorio temporal fuera del repo arranca el demo con `SPA_ENGINE=vanilla`: home, una demo, back/forward y URL inexistente.
- **CA6** `pnpm typecheck` no suma errores por los tests nuevos.
- **CA7** Con `SPA_ENGINE=jquery` el demo sigue igual; no queda ningún `v5` de `spa-loader-content-html.js` en `src/` ni en el HTML Shiki regenerado.
- **CA8** Los documentos vigentes que enumeran paquetes publicables nombran `@antonydevtech/vanilla-spa-core`.
- **CA9** El motor vive en `packages/vanilla-spa-core/src/plugins/spa-loader-content-html/v6/spa-loader-content-html.js`, el specifier público `@antonydevtech/vanilla-spa-core/spa-loader-content-html.js` resuelve a ese archivo y `SPA_ENGINE=vanilla` compila y arranca igual.

## Verificación

```bash
pnpm --filter @antonydevtech/vanilla-spa-core test
pnpm test
pnpm typecheck
pnpm pack --filter @antonydevtech/vanilla-spa-core   # + auditar el .tgz con tar -tzf
pnpm --filter @antonydevtech/vanilla-spa-core publish --dry-run --no-git-checks --access public
SPA_ENGINE=vanilla pnpm dev   # smoke manual: home, una demo, back/forward y URL inexistente
```

## Decisiones

- **Espejo de la SPEC 18.** Mismo runner (`node:test`), misma `jsdom` y mismo estilo de helpers. El motor vanilla no tiene loaders clásicos que mockear: la suite es más chica y no necesita `--experimental-test-module-mocks`.
- **No se toca `test/server.js`.** Es un fixture manual con puerto fijo; los tests usan su propio servidor efímero.
- **`0.1.0` y generación `v6`**, la misma frontera que `jquery-spa-core` (decisión del 2026-12-13).
- **La publicación real la hace el dueño.** El agente deja el tarball auditado y el dry-run verdes.
- **Los textos del demo cierran la unidad 20b**, en el mismo commit de la publicación, para que `src/` y el paquete digan lo mismo.

## Riesgos

- **Fidelidad del DOM.** jsdom no tiene View Transitions ni todas las APIs de layout; el motor las consulta de forma defensiva (`hasUAVisualTransition`, `activeViewTransition`). Si el motor cae por una API ausente, el test lo expone: se completa el entorno del test, no se parchea el motor.
- **`fetch` relativo.** El `fetch` de Node no resuelve URLs relativas. El motor arma URLs con `base`; los tests usan URLs absolutas del servidor de fixtures.
- **Carreras por timing.** Toda espera va sobre eventos (`spa:route-loaded`) y promesas, nunca `setTimeout`.
- **Puertos.** El servidor de fixtures escucha en `127.0.0.1:0` y se cierra en `after()`: nunca un puerto fijo ni un server huérfano.
- **`workspace:*` en el tarball.** Verificar que pnpm reescriba el rango a la versión pública de `dev-logger`; si no, se declara el rango antes de publicar.
- **Shiki depende de `app/`.** `pnpm code-highlight` lee desde `app/`: corre `pnpm refresh` primero, y un `pnpm dev` en marcha puede dejar `src/markdown-shiki` transitoriamente modificado.
- **Cobertura aparente.** Diez afirmaciones no son el 100% del motor: fijan los contratos nombrados, no prometen cobertura.

## Qué **no** entra en esta spec

No se publica realmente en npm (lo hace el dueño), no se toca `spa-loading-effect`, `spa-server` ni `spa-build`, y no se corrige ningún defecto de comportamiento del motor: si aparece uno, se caracteriza y se anota como hallazgo.

## Resultado

Implementada el 2026-12-19 en `feat/vanilla-spa-core-publicacion-npm`:

- **20a — caracterización:** suite con `node:test` + `jsdom`: **25 tests verdes** (smoke 4, start 4, route-contract 3, navigation 14), `pnpm test` de la raíz en **77 tests, 0 fallos** con el sexto filtro; `packages/vanilla-spa-core/src` sin un solo cambio en toda la unidad 20a; desvíos de A2/A4/A7/A10 documentados en el ODD.
- **20b — publicación:** motor movido a `src/plugins/spa-loader-content-html/v6/spa-loader-content-html.js` (4 ajustes, logger `6.0.0`), metadata `0.1.0`, `LICENSE` ISC, README de consumidor, docs publicables y los 14 textos del demo a `v6` con Shiki regenerado (15 archivos). Tarball auditado (9 archivos, sin `test/` ni `node_modules/`, `dev-logger` reescrito a `0.1.1`), `publish --dry-run --no-git-checks` al registry correcto e instalación del `.tgz` fuera del repo con `start` y `spaLoaderContentHtml` resolviendo desde el `node_modules` temporal.
- **Smoke manual** con `SPA_ENGINE=vanilla`: home, demo HTML5 con `spa-loader-content-html.js v6`, back/forward y URL inexistente → 404.
- **Pendiente fuera de la spec:** el `pnpm publish` real (credenciales y 2FA del dueño).

Detalle, evidencia y desvíos: `odd/tasks/20-publicacion-vanilla-spa-core.md` (L1–L11).
