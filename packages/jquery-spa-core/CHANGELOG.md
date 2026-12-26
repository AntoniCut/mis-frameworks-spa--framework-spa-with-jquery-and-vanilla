# Changelog

Versiones publicadas de `@antonydevtech/jquery-spa-core` en npm. La versión del
paquete es independiente de la versión del demo de este repositorio.

## 0.1.1 — 2026-12-26

### Añadido

- Tipos públicos normalizados en `types/jquery-spa-core-package.d.ts` como
  módulo real (`JquerySpaCoreStartOptions` y `start`), sin `declare module`
  ambiente.
- `package.json` declara `"types"` y la condición `"types"` en `"exports"` para
  `.` y `./start.js`.

Sin cambios en la API ni en el comportamiento.

## 0.1.0 — 2026-12-13

Primera versión estable.

### Añadido

- Plugin `spaWithMethodLoadFromJQuery` en la generación **v6**, registrado como
  `$.fn.spaWithMethodLoadFromJQuery`, con `start({ isJQueryModule, initSpa })`
  como punto de entrada.
- **jQuery 4.1.0** y **jQuery UI 1.14.2** incluidos, sin peers: módulo ESM, min
  clásico y descriptor de CDN de jQuery, y los widgets `draggable`, `mouse`,
  `sortable`, `resizable`, `dialog`, `datepicker`, `button`, `controlgroup`,
  `checkboxradio` y `tooltip` con sus dependencias, más los 25 temas.
- **Assets autolocalizados**: los min clásicos y la carpeta de temas se resuelven
  desde la ubicación del paquete con `import.meta.url`; `pathThemes` queda como
  override.
- Manifiesto de rutas con lazy loading de módulos, View Transitions API,
  History API, caché de módulos y eventos personalizados.
- `LICENSE` ISC y README orientado al consumidor.

### Notas

- Dependencia de runtime: `@antonydevtech/dev-logger` (sale como `0.1.1` en el
  tarball).
- `src/libs/` incluye los vendors minificados: el tarball ronda los 790 KB
  comprimidos, 431 archivos, 380 de ellos temas.
- No trae build propio: hay que servir `src/` y declarar en el import map la
  entrada exacta y la de prefijo.

## 0.0.0-stage — 2026-12-13

Placeholder que npm genera durante la publicación con aprobación en dos pasos.
No es una versión publicada a propósito: al ser un prerelease de `0.0.0` queda
por debajo de `0.1.0`, así que nunca fue `latest`. No usarla ni despublicarla.
