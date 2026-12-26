# Changelog

Versiones publicadas de `@antonydevtech/spa-loading-effect` en npm. La versión
del paquete es independiente de la versión del demo de este repositorio.

## 0.1.1 — 2026-12-26

### Añadido

- Tipos públicos normalizados en `types/spa-loading-effect-package.d.ts` como
  módulo real (`effectLoadingPage`), sin `declare module` ambiente.
- `package.json` declara `"types"` y la condición `"types"` en `"exports"` para
  `.` y `./effect-loading-page.js`.

Sin cambios en la API ni en el comportamiento.

## 0.1.0 — 2026-12-20

Primera versión estable.

### Añadido

- `effectLoadingPage()`: mantiene visible `#loader` hasta la primera ruta y
  después aplica `fade-in` a `#layout` y `fade-out` a `#loader`, que se quita del
  DOM al terminar la transición.
- Espera la primera ruta con `window.__spaFirstRouteLoaded`, o los eventos
  `spa:first-route-loaded` y `spa:route-load-error` en `document`, con un límite
  de 6000 ms y fallback.
- Logging por `@antonydevtech/dev-logger` con scope
  `spa-loading-effect/effect-loading-page` y versión `0.1.0`: banner de arranque,
  `warn` del fallback y `error` de los tres fallos (loader o layout ausentes,
  error de carga de ruta y rechazo del efecto).
- `LICENSE` ISC y README con el DOM requerido, los eventos y la nota del CSS.

### Notas

- Única dependencia de runtime: `@antonydevtech/dev-logger` (sale como `0.1.1`
  en el tarball).
- El CSS no viaja en el paquete: las clases `fade-out` y `fade-in` son del sitio
  consumidor.
- Los siete `console.*` que el paquete tenía antes se migraron a `dev-logger` en
  esta misma versión.
- Suite de caracterización de 7 tests con `node:test` + `jsdom` (SPEC 21);
  tarball de 7 archivos.

## 0.0.0-stage — 2026-12-20

Placeholder que npm genera durante la publicación con aprobación en dos pasos.
No es una versión publicada a propósito: al ser un prerelease de `0.0.0` queda
por debajo de `0.1.0`, así que nunca fue `latest`. No usarla ni despublicarla.
