# Plan — Caracterización de `@antonydevtech/jquery-spa-core`

> Estado: implementado (2026-12-13)
> Spec: `specs/18-caracterizacion-jquery-spa-core.md`
> Rama: `feat/jquery-spa-core-publicacion-npm`

## Contexto

- `packages/jquery-spa-core/` **no tiene tests**: solo `src/`, `types/` y `node_modules`.
- El paquete son tres capas: `src/start.js` (177 líneas, elige rama de carga), los loaders (`src/libs/jquery/` clásico, `src/libs/jquery-module/` ESM) y el plugin v5 (2600 líneas).
- `start.js` usa `isJQueryModule = options.isJQueryModule !== false`: el default es ESM y solo un `false` explícito llega a la cadena CDN → local.
- El plugin navega en tres fases: preload con `.load()` sobre un documento inerte, mutación dentro de `startViewTransition`, y meta asíncrona. Las navegaciones viejas se descartan comparando `navigationToken`, no se abortan.
- El contrato de ruta es `import(`${routeModulesBase}/${file}.js`)` y **el primer export** del módulo es la ruta.
- `fetchHtmlContent` no rechaza por HTTP: un 404 de vista se resuelve como `<p>Error …</p>`.
- Los tests del repo usan `node:test` + `node:assert/strict`, banner de archivo y JSDoc en español. `pnpm test` de la raíz encadena `api`, `spa-server`, `spa-build` y `dev-logger`; este paquete entra quinto.
- No hay `jsdom`, `happy-dom` ni `linkedom` instalados: el DOM es la decisión de infraestructura de esta spec.

## Decisión

- **`jsdom` como `devDependency` de `packages/jquery-spa-core`.** Es la única dependencia nueva y no viaja en el tarball. Requiere el OK explícito del dueño porque `AGENTS.md` prohíbe agregar dependencias sin pedido.
- **HTTP real** con `node:http` en puerto efímero para servir las vistas: se prueba `.load()` de verdad.
- **`file://`** como `routeModulesBase` para los módulos de ruta: `import()` nativo, sin servidor ni mock.
- **`mock.module`** de `node:test` para la rama clásica, sin cargar `<script>`.

## Estructura

```text
packages/jquery-spa-core/
├── package.json                     # + "test": "node --test", + devDependency jsdom
├── test/
│   ├── fixtures/
│   │   ├── view-a.html              # contenido de vista A
│   │   ├── view-b.html              # contenido de vista B
│   │   ├── components/
│   │   │   └── layout.html          # fragmento de componente
│   │   └── routes/
│   │       ├── route-a.js           # export default objeto Route
│   │       ├── route-b.js           # segundo export presente: gana el primero
│   │       └── route-broken.js      # import que lanza
│   ├── helpers/
│   │   ├── dom.js                   # JSDOM + globals (window, document, history, CustomEvent)
│   │   ├── http-server.js           # servidor estático con puerto efímero
│   │   └── spa.js                   # arranque limpio del plugin sobre un fixture
│   ├── start.test.js                # A1–A3
│   ├── route-contract.test.js       # A4–A5
│   └── navigation.test.js           # A6–A10
```

## Pasos

**T1 — Infraestructura.** Agregar `jsdom` a `devDependencies` del paquete, `"test": "node --test"` en sus scripts, y el filtro del paquete a la cadena `test` de la raíz. Escribir `test/helpers/dom.js` con la construcción de `JSDOM` y la asignación de globals, y un test de humo que instancie el DOM y verifique que `window` y `document` existen. Verificación: `pnpm --filter @antonydevtech/jquery-spa-core test` verde con 1 test.

**T2 — Fixtures.** Crear las vistas HTML, el fragmento de componente y los tres módulos de ruta. Escribir `test/helpers/http-server.js` (escucha en `127.0.0.1:0`, expone `baseUrl`, cierra en `after()`), y `test/helpers/spa.js`, que monta el contenedor, carga jQuery 4.x desde `node_modules`, registra el plugin y lo aplica con el manifest del test. Verificación: un test que hace `.load()` contra el fixture y compara el HTML.

**T3 — Arranque y contrato de ruta (A1–A5).** `start.test.js` para las tres formas de invocar `start()`, usando `mock.module` en A3. `route-contract.test.js` para la URL del módulo, el primer export, el módulo roto y su no-reintento. Verificación: los cinco tests verdes.

**T4 — Navegación (A6–A10).** `navigation.test.js`: DOM intacto durante la fase 1, descarte por token con dos navegaciones encimadas, 404 pintado como HTML, `pushState`/`replaceState`/`popstate` y el `components` con URL falsa. Cierre con el smoke manual del demo en `engine=jquery`. Verificación: suite completa verde y `pnpm test` de la raíz verde.

## Verificación

```bash
pnpm --filter @antonydevtech/jquery-spa-core test
pnpm test
SPA_ENGINE=jquery pnpm dev
```

En el smoke manual: home, una demo, back/forward y una URL inexistente. Además, con `engine=vanilla` el repo debe seguir arrancando igual (esta spec no lo toca, pero el filtro nuevo de `pnpm test` no puede romperlo).

## Riesgos

- **Fidelidad del DOM.** jsdom no tiene `startViewTransition` ni `matchMedia`. Si el plugin cae por una API ausente, el test lo va a exponer como fallo y hay que completar el entorno, no parchear el plugin.
- **Carreras.** Toda espera va sobre promesas y eventos; `setTimeout` en un test de las tres fases es una bomba de tiempo.
- **`mock.module` es experimental** en `node:test`. Si da problemas, A3 se degrada a un test de la rama ESM más un smoke manual de la clásica, y se anota la deuda.
- **Puertos.** El servidor de fixtures escucha en `127.0.0.1:0` y se cierra en `after()`: nunca un puerto fijo, nunca un server huérfano.

## Evidencia de cierre

Se anota en `odd/tasks/18-caracterizacion-jquery-spa-core.md` con el conteo de tests, el resultado de `pnpm test` y el nombre del commit que el dueño revisa.

## Desvíos respecto de este plan

- El script del paquete quedó `node --test --experimental-test-module-mocks 'test/*.test.js'`: sin el flag, `mock.module` es `undefined` en Node 24.22.3 y A3 no se puede afirmar; el glob evita que `node --test` tome helpers y fixtures como tests.
- A5 se afirma con el aviso de no-reimport del plugin (spy sobre `console.warn`), no con un contador de imports: Node evalúa una sola vez un módulo que lanza.
- El tipado se verificó con `npx -y -p typescript@5 tsc -p jsconfig.json --noEmit` (no hay `tsc` en el repo); 30 errores en `test/` → 0.
- Smoke en navegador diferido a la SPEC 19: esta spec no tocó `src/`.
