# Changelog

Versiones publicadas de `@antonydevtech/spa-build` en npm. La versión
del paquete es independiente de la versión del demo de este repositorio.

## 0.1.0 — 2026-12-26

Primera versión estable.

### Añadido

- `registerGulp({ projectRoot, config })` en `./register-gulp.js`: registra las
  37 tareas comunes y las del motor elegido (`copyFrameworkJquerySpaCore`,
  `copyVendorJQuery` y `copyVendorJQueryUI` en jQuery;
  `copyFrameworkVanillaSpaCore` en vanilla) a partir de `spa.config.js`.
- `generateMarkdownShiki({ projectRoot, config })` en
  `./generate-markdown-shiki.js` y su CLI (`node
  node_modules/@antonydevtech/spa-build/src/generate-markdown-shiki.js`):
  bloques HTML con Shiki en `dirs.markdownShiki` a partir de las entradas
  `MarkdownShikiHtml` de las rutas.
- Tareas de build: copia `src/` a `app/` (config de `site-base`, plantilla del
  motor elegido, runtime de los paquetes y vendors de jQuery), SCSS con
  `site-base()`, conversión AVIF de capturas, minificado a `dist/`, filtrado del
  shell por motor con `%SITE_BASE%` y swap del logger por el no-op de producción.
- Logging por `@antonydevtech/dev-logger` con scopes
  `spa-build/create-gulp-tasks` y `spa-build/generate-markdown-shiki`, versión
  `0.1.0`; los diez `console.*` previos se migraron en esta versión.
- `LICENSE` ISC y `README.md` con los módulos, el `gulpfile.js`, el CLI,
  `spa.config.js` y lo que espera del proyecto consumidor.

### Notas

- Dependencias de runtime: `@antonydevtech/spa-server` (sale como `0.1.0` en el
  tarball), `@antonydevtech/dev-logger` (`0.1.1`) y once paquetes de terceros
  del catálogo (`del`, `dotenv`, `gulp`, `gulp-clean-css`, `gulp-htmlmin`,
  `gulp-plumber`, `gulp-sass`, `gulp-terser`, `sass`, `sharp` y `shiki`).
- `engines.node >=24.0.0`, igual que la raíz.
- Suite de caracterización de 31 tests con `node:test` (SPEC 23); tarball de 15
  archivos.
- `exports` sin `"."` ni `bin`; `types/` viaja en el tarball para el `checkJs`
  del repositorio, sin campo `"types"`.
