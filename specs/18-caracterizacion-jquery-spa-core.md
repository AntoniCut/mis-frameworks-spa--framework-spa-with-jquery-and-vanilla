# SPEC 18 — Caracterización de `@antonydevtech/jquery-spa-core`

> **Estado:** Implementada
> **Depende de:** SPEC 04 (`specs/04-jquery-spa-core.md`)
> **Referencia:** `references/plan/18-caracterizacion-jquery-spa-core.md`
> **Fecha:** 2026-12-13
> **Objetivo:** Congelar con tests el comportamiento observable del plugin SPA v5 antes de moverlo a v6, autolocalizar sus rutas y publicarlo, para que ningún cambio de la SPEC 19 rompa algo en silencio.

## Por qué existe

`packages/jquery-spa-core/` no tiene un solo test: contiene `src/`, `types/` y `node_modules`. Todo lo que hace el plugin —dos ramas de arranque, tres fases de navegación, descarte de navegaciones viejas por token, contrato de ruta por primer export, 404 que se pinta en el DOM en vez de rechazar— está sostenido por convención y por un demo que hoy funciona.

La SPEC 19 renombra la generación a `v6/`, mueve tres rutas duras del host al propio paquete y sube jQuery a 4.1.0. Sin red de tests, esos cambios no tienen forma de verificarse: el modo de falla es una vista que no carga, en el navegador, a mano.

Esta spec **no corrige nada**: congela lo que hay. Cada test es una afirmación sobre el comportamiento actual.

## Alcance

**Entra:**

- Infraestructura de test del paquete: `node:test`, DOM de `jsdom` y el paquete sumado a la cadena de `pnpm test` de la raíz.
- Arranque: `start()` como selector de rama según `isJQueryModule`, registro del plugin y llamada a `initSpa`.
- Contrato de ruta: URL `${routeModulesBase}/${file}.js`, primer export como ruta, módulo roto que no se reintenta.
- Las tres fases de navegación y el descarte por `navigationToken`.
- Errores: 404 de vista resuelto como HTML en vez de rechazo, y los eventos `spa:route-load-error` / `spa:first-route-loaded`.
- Smoke manual del demo con `SPA_ENGINE=jquery` como cierre de la spec.

**Fuera de alcance:**

- Cambiar comportamiento, corregir bugs o mejorar nada del plugin o de `start.js`.
- Los loaders clásicos (`src/libs/jquery/*/scripts/` y `fallback-jquery-jquery-ui.js`): inyectan `<script>` y se verifican en navegador real, no en jsdom. Su verificación es el smoke manual.
- `actionsNavbar()` más allá de comprobar que se ejecuta sin lanzar.
- `vanilla-spa-core`, `spa-build`, `spa-server`, `api/` y `src/`: sus tests ya existen y no se tocan.

## Contrato

### Infraestructura

`node:test` no trae DOM y jQuery no arranca sin `document`. Los caminos posibles:

| Opción | Qué implica | Veredicto |
|---|---|---|
| `jsdom` como `devDependency` del paquete | `createHTMLDocument`, `XMLHttpRequest` y `history` fieles; `jQuery.load()` funciona contra HTTP real | **Recomendada** |
| `happy-dom` | más liviano, menos fiel en `createHTMLDocument` y XHR | alternativa |
| Stub de DOM escrito a mano | cero dependencias nuevas, pero reimplementar medio navegador para jQuery | descartada |

`AGENTS.md` prohíbe agregar dependencias si no se piden. Esta spec **pide autorización explícita**: `jsdom` entra solo como `devDependency` de `packages/jquery-spa-core`; no viaja en el tarball y no toca el runtime.

> **Autorizado** por el dueño el 2026-12-13. Es la única dependencia nueva de esta spec.

### Cómo se ejercita el código real sin mockear jQuery

- **Fixture HTTP:** un servidor `node:http` sirve `packages/jquery-spa-core/test/fixtures/` en un puerto efímero. `jQuery.load()` descarga HTML de verdad por la misma ruta que en producción.
- **Módulos de ruta:** `routeModulesBase` apunta a un `file://` del directorio de fixtures. `import()` de Node lo resuelve y el código del plugin no cambia.
- **View Transitions:** jsdom no define `document.startViewTransition`. Se afirma que el plugin degrada a mutación directa, y que la usa cuando se define un doble.
- **Rama clásica:** `start({ isJQueryModule: false })` se verifica con `mock.module` de `node:test` sobre `fallback-jquery-jquery-ui.js`, sin cargar scripts.

### Qué se afirma

Cada test es una afirmación, no una intención:

- **A1** `start()` sin `initSpa` lanza.
- **A2** `start({ initSpa })` y `start({ isJQueryModule: true, initSpa })` registran el plugin y llaman `initSpa` (rama ESM, que es el default).
- **A3** `start({ isJQueryModule: false, initSpa })` usa la cadena clásica y no la ESM.
- **A4** Una ruta con `file: 'x'` importa `${routeModulesBase}/x.js` y toma el **primer export** del módulo.
- **A5** Un módulo que falla al importar entrega el 404 y no se reintenta en una segunda navegación.
- **A6** Durante la FASE 1 el DOM vivo no cambia: el HTML se descarga sobre un documento inerte.
- **A7** Una navegación disparada mientras otra está en vuelo no se pinta: gana la última y la vieja se descarta.
- **A8** Un 404 de vista pinta `Error <status> al cargar: <url>` en el contenedor y no rechaza.
- **A9** `source === 'click'` hace `history.pushState`; `init` hace `replaceState`; `popstate` nunca hace push.
- **A10** Un `components` con URL falsa oculta y vacía el contenedor.

## Plan de implementación

Cuatro tareas, detalladas en `references/plan/18-caracterizacion-jquery-spa-core.md`:

1. Infraestructura: `jsdom`, script `test`, cadena de la raíz y un test trivial de humo.
2. Fixtures: servidor HTTP, HTML de vistas y módulos de ruta.
3. Tests de arranque y contrato de ruta (A1–A5).
4. Tests de fases, token, 404 y componentes (A6–A10), más el smoke manual.

## Criterios de aceptación

- **CA1** `pnpm --filter @antonydevtech/jquery-spa-core test` corre verde, sin red externa y sin puertos fijos.
- **CA2** `pnpm test` de la raíz sigue verde y ahora incluye el paquete.
- **CA3** Ningún archivo de `src/` cambia de comportamiento ni se edita para "hacer pasar" un test. Si un test contradice el código, se corrige el test y se documenta la diferencia.
- **CA4** Los fixtures y los tests no viajan en el tarball publicado (lo verifica la SPEC 19).

## Verificación

```bash
pnpm --filter @antonydevtech/jquery-spa-core test
pnpm test
SPA_ENGINE=jquery pnpm dev   # smoke manual: home, una demo, back/forward y una URL inexistente
```

El smoke manual comprueba además lo que jsdom no puede: la cadena clásica de scripts y los themes de jQuery UI.

## Decisiones

- **jsdom, no happy-dom.** `createHTMLDocument` y `XMLHttpRequest` son justo los dos APIs que este plugin usa.
- **HTTP real, no mock de `$.load`.** Mockear el método dejaría sin probar la fase que más importa.
- **`file://` para módulos de ruta.** Evita un servidor y no altera el código.
- **Los loaders clásicos no se testean en jsdom.** Inyectan `<script>`; falsear eso verifica el stub, no el plugin.
- **Los tests importan el plugin desde `v5/`.** La SPEC 19 reapunta ese import a `v6/` en el mismo commit del rename.

## Riesgos

- **Tests que verifican el entorno y no el plugin.** Mitigación: cada test falla si se rompe el código real; ningún test toca funciones internas, solo el objeto `$` y el DOM.
- **Carreras por timing.** Las tres fases son asíncronas: los tests esperan promesas y eventos, nunca `setTimeout`.
- **Costo de mantenimiento.** Son tests de caracterización: si un comportamiento cambia a propósito, se actualiza el test en la spec que lo cambia, y no al revés.
- **Cobertura aparente.** Diez afirmaciones no son el 100% del plugin. La spec no promete cobertura, promete que los contratos nombrados quedan clavados.

## Qué **no** entra en esta spec

No se publica nada, no se renombra la generación, no se autolocalizan rutas y no se sube jQuery. Todo eso es la SPEC 19.

## Resultado

Implementada el 2026-12-13 en `feat/jquery-spa-core-publicacion-npm`: **12 tests, 12 verdes** (`test/smoke.test.js`, `start.test.js`, `route-contract.test.js`, `navigation.test.js`), `pnpm test` de la raíz en **52 tests, 0 fallos**, `src/` sin un solo cambio y **0 errores de tipado** en `packages/jquery-spa-core/test/**` (proyecto: 1783 → 1753, todos preexistentes fuera de los tests).

Detalle, desvíos aceptados y evidencia: `odd/tasks/18-caracterizacion-jquery-spa-core.md` (L6–L8).

Un hallazgo pasa a la SPEC 19: con `base: ''` un click de navegación nunca hace `pushState` (`buildPathname()` produce `'//<path>'` y `new URL()` lo colapsa a `'/'`). Está caracterizado con `base` no vacía; el arreglo no entra acá. El smoke manual en navegador se difirió a la SPEC 19 porque esta spec no modificó `src/`.
