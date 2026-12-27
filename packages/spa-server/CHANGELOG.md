# Changelog

Versiones publicadas de `@antonydevtech/spa-server` en npm. La versión
del paquete es independiente de la versión del demo de este repositorio.

## 0.1.1 — 2026-12-27

Preparada para publicación; el publish real lo corre el dueño con `npm login` y 2FA.

### Añadido

- Binarios públicos `spa-server-dev`, `spa-server-stop-dev`, `spa-server-preview` y
  `spa-server-stop-preview` en `package.json`, sin rutas hardcodeadas a `node_modules`.
- Shebang `#!/usr/bin/env node` y permiso de ejecución en los cuatro entrypoints.
- Tests de bins: arranque y parada con los nuevos binarios, layout de pnpm con
  symlinks y `realpath`, compatibilidad con las rutas anteriores y rechazo de
  procesos ajenos y de `-e`/`--eval`.

### Cambiado

- Los stop scripts reconocen instancias lanzadas con `spa-server-dev` y
  `spa-server-preview` (symlink de `node_modules/.bin` y resolución real de pnpm),
  mantienen compatibilidad con `packages/spa-server/src/...` y
  `node_modules/@antonydevtech/spa-server/src/...`, exigen `cwd === projectRoot` y
  siguen rechazando procesos ajenos y la invocación con `-e`/`--eval`.
- `README.md` documenta el uso con bins para consumidores.
- Versión del logger a `0.1.1`, igual que la versión del paquete.

## 0.1.0 — 2026-12-20

Primera versión estable.

### Añadido

- `site-base.js`: `base` validada desde `SITE_BASE` en Node (vacía o `/` para la
  raíz, sin barra final) o desde `<base href>` en el navegador.
- `engine-shell.js`: `normalizeEngine()`, `resolveConfiguredEngine()` y
  `resolveEngineShell()`, con `SPA_ENGINE` por encima de `spa.config.js` y
  `jquery` por defecto.
- Entradas CLI `dev-server.js` (BrowserSync, live reload, PHP y `api/src/app.js`
  opcionales), `preview-server.js` (sirve `dist/`, `--open`),
  `stop-dev-server.js` y `stop-preview-server.js`.
- Los stop scripts reconocen la instancia propia tanto en el monorepo
  (`packages/spa-server/...`) como instalada
  (`node_modules/@antonydevtech/spa-server/...`).
- Logging por `@antonydevtech/dev-logger` con scope `spa-server/<archivo>` y
  versión `0.1.0`.
- `LICENSE` ISC y README con los módulos, las variables de entorno y lo que
  espera del proyecto consumidor.

### Notas

- Dependencias de runtime: `browser-sync`, `dotenv`, `express` y
  `@antonydevtech/dev-logger` (sale como `0.1.1` en el tarball).
- `engines.node >=24.0.0`, igual que la raíz.
- Suite de caracterización de 58 tests con `node:test` (SPEC 22); tarball de 13
  archivos.
