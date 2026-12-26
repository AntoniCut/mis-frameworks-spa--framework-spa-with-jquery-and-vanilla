# Changelog

Versiones publicadas de `@antonydevtech/dev-logger` en npm. La versión del
paquete es independiente de la versión del demo de este repositorio.

## 0.1.2 — 2026-12-26

### Añadido

- Tipos públicos normalizados en `types/dev-logger-package.d.ts` como módulo
  real (`DevLoggerLevel`, `DevLoggerConsole`, `DevLoggerOptions`, `DevLogger` y
  `createLogger`), sin `declare module` ambiente.
- `package.json` declara `"types"` y la condición `"types"` en `"exports"` para
  `.` y `./global.js`.
- `types/global.d.ts` declara el global `DevLogger` que publica `./global.js`.

Sin cambios en la API ni en el comportamiento.

## 0.1.1 — 2026-12-12

### Añadido

- El tarball incluye `LICENSE`, con el texto ISC que el manifiesto ya declaraba
  desde la `0.1.0`. npm agrega los archivos `LICENSE*` automáticamente, así que
  no hizo falta tocar `files`.

Sin cambios en la API ni en el comportamiento.

## 0.1.0 — 2026-12-06

Primera versión estable.

### Añadido

- `createLogger({ scope, version, level, color, console })` devuelve un logger
  congelado; `scope` es obligatorio y no puede estar vacío.
- Métodos `banner()`, `section()`, `debug()`, `info()`, `success()`, `warn()` y
  `error()`, que pasan los argumentos crudos a la consola.
- Niveles `debug`, `info`, `success`, `warn`, `error` y `silent` como severidad
  mínima de impresión.
- `color: 'auto'` usa `%c` en navegador; en Node la salida es plana
  `[scope] mensaje`.
- Opción `console` para inyectar la consola de salida en los tests.
- Export `./global.js`, que publica la fábrica en `globalThis.DevLogger` para
  los scripts clásicos que no pueden importar un módulo ESM.
- `src/index.prod.js`, el logger no-op que el build de este framework usa para
  reemplazar el logger completo en producción. No es un export público.

### Notas

- Sin dependencias.
- No hace monkey-patch de `console` ni registra instancias globales.

## 0.0.0-stage — 2026-12-06

Placeholder que npm genera durante la publicación con aprobación en dos pasos.
Aparece 76 segundos antes que la `0.1.0` y no es una versión publicada a
propósito.

No usarla ni despublicarla: al ser un prerelease de `0.0.0` queda por debajo de
`0.1.0`, así que nunca fue `latest`.
