# Changelog

Versiones publicadas de `@antonydevtech/vanilla-spa-core` en npm. La versión del
paquete es independiente de la versión del demo de este repositorio.

## 0.1.0 — 2026-12-19

Primera versión estable.

### Añadido

- Motor SPA vanilla en generación **v6**
  (`src/plugins/spa-loader-content-html/v6/`): `spaLoaderContentHtml(options)`
  carga vistas con `fetch` y `AbortSignal`, las parsea con `DOMParser` sobre un
  documento inerte e inyecta un `DocumentFragment` con `document.importNode`.
- `start({ initSpa })` o `start(options)` como punto de entrada; re-exporta
  `spaLoaderContentHtml`.
- Manifiesto de rutas (`routeManifest`), módulos de ruta por primer export, mapa
  `components` (selector/id → URL); `undefined` oculta el contenedor.
- Historial con `pushState` sólo desde `click`, `replaceState` desde `init` y
  `popstate` que nunca hace `pushState`; View Transitions API.
- Eventos `spa:route-loaded`, `spa:first-route-loaded` y `spa:route-load-error`.
- `LICENSE` ISC y README orientado al consumidor.

### Notas

- Sin jQuery, sin vendors y sin peers; única dependencia de runtime
  `@antonydevtech/dev-logger` (sale como `0.1.1` en el tarball).
- Un módulo de ruta que falla al importarse entrega la 404 y no se reintenta.
- Suite de caracterización de 25 tests con `node:test` + `jsdom` (SPEC 20);
  tarball de 9 archivos.

## 0.0.0-stage — 2026-12-19

Placeholder que npm genera durante la publicación con aprobación en dos pasos.
No es una versión publicada a propósito: al ser un prerelease de `0.0.0` queda
por debajo de `0.1.0`, así que nunca fue `latest`. No usarla ni despublicarla.
