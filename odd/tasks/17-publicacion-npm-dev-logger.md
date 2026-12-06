# ODD — SPEC 17 Publicación de `@antonydevtech/dev-logger` en npm

Objetivo, alcance y criterios: `specs/17-publicacion-npm-dev-logger.md` (fuente de verdad, no se copia aquí).
Rama: `chore/dev-logger-publicacion-npm` (desde `main` limpio, `f39d472`). Entrega: el usuario revisa y commitea. Verificación: `pnpm --filter @antonydevtech/dev-logger test`, `pnpm test`, `pnpm pack`, `tar -tzf`, `pnpm publish --dry-run` y `git diff --check`.

## Specs

- S1 — Metadata: quitar `private` solo al logger, agregar `author`, `files`, `publishConfig` y `repository`, y dejar `"private": true` en la raíz.
- S2 — README y docs: `packages/dev-logger/README.md` orientado al consumidor y nota de publicación en `AGENTS.md`.
- S3 — Verificación: tests, tarball, dry-run sin publicar, cierre de spec y ODD.

## Tasks

- [x] T1 — S1-S3 — inline — rama, spec, plan y ODD.
- [x] T2 — S1-S2 — inline — metadata del logger, guard de la raíz, README y `AGENTS.md`.
- [x] T3 — S3 — inline — tests, `pnpm pack`, revisión del tarball, dry-run y cierre.

## Log

- L1 (2026-12-06, pedido original, verbatim; espacios normalizados):

```text
Implementa la Spec 17 - Publicación en NPM.

Spec    Alcance                                                                                                             Depende de
  17    Publicación en npm: private, files, publishConfig, repository, README,
            versión y qué entrypoint se publica; pnpm pack + dry-run.                                                          14-16
```

- L2 (2026-12-06, alcance elegido, verbatim; espacios normalizados):

```text
El 1. que creo que es algo de esto:

Publicación en npm: private, files, publishConfig, repository, README,
            versión y qué entrypoint se publica; pnpm pack + dry-run.
```

- L3 (2026-12-06, aprobación, verbatim):

```text
Plan aprobado. adelante
```

- L4 (2026-12-06, decisiones): solo `@antonydevtech/dev-logger`; el resto de paquetes conserva `private`. Versión `0.1.0`. Entrypoints `.` → `src/index.js` y `./global.js` → `src/global.js`; `src/index.prod.js` viaja en el tarball para el swap de `spa-build` pero no se expone como `./prod`. `files: ["src", "types"]`. Sin campo `types`. `publishConfig.access: public`. `repository` con `directory: packages/dev-logger`. Raíz `"private": true` como guard. README del paquete en español. La publicación real queda fuera; el alcance termina en `pnpm pack` y `publish --dry-run`.

- L5 (2026-12-06, T2-T3 verificados y cierre): `packages/dev-logger/package.json` pierde `private` y suma `author`, `license` reubicada, `repository`, `files: ["src", "types"]` y `publishConfig.access: public`; la raíz suma `"private": true`. `packages/dev-logger/README.md` documenta instalación, uso, opciones, métodos, navegador/Node, puente `global.js`, producción y licencia. `AGENTS.md` deja escrito que es el único paquete publicable y los comandos de verificación. `pnpm install --frozen-lockfile` queda `Already up to date`; `pnpm --filter @antonydevtech/dev-logger test` 20/20; `pnpm test` 40/40 (API 11 + `spa-server` 4 + `spa-build` 5 + `dev-logger` 20). `pnpm --filter @antonydevtech/dev-logger pack` genera `antonydevtech-dev-logger-0.1.0.tgz` en la raíz del repo con 9 archivos: `package.json`, `README.md`, cinco de `src/` y dos de `types/`; sin `test/` ni `node_modules/`. El `package.json` del tarball no tiene `private` ni `workspace:`/`catalog:`. Un proyecto temporal fuera del repo instaló el tarball con `npm install`: `import '@antonydevtech/dev-logger'` devolvió `createLogger` y `import '@antonydevtech/dev-logger/global.js'` publicó `globalThis.DevLogger.createLogger` (`logger: function function`, `global: function`). El dry-run responde `📦 @antonydevtech/dev-logger@0.1.0 → https://registry.npmjs.org/` y `[WARN] Skip publishing @antonydevtech/dev-logger@0.1.0 (dry run)`. `git -c core.whitespace=cr-at-eol diff --check` limpio. El `.tgz` y el proyecto temporal se borraron. No se publicó nada: `npm whoami` responde 401. `Risk: none`: metadata, README y guard; sin cambios de runtime, datos, seguridad, contratos ni concurrencia; tests y tarball verificados. Cierra la feature; el usuario revisa y commitea.
