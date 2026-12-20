# ODD — SPEC 22 Caracterización y publicación de `@antonydevtech/spa-server@0.1.0`

Objetivo, alcance y criterios: `specs/22-publicacion-spa-server.md` (fuente de verdad, no se copia aquí).
Plan: `references/plan/22-publicacion-spa-server.md`.
Rama: `feat/spa-server-publicacion-npm`. Entrega: el usuario revisa y commitea. Verificación: `pnpm --filter @antonydevtech/spa-server test`, `pnpm test`, pack + `tar -tzf`, `publish --dry-run --access public`, instalación del `.tgz` fuera del repo y `pnpm build` con los dos motores.

## Specs

- S1 — Suite de caracterización: `node --test`, sin dependencia nueva; A1–A8 congelan el comportamiento observable de `site-base.js` (Node y navegador con `document` simulado), `engine-shell.js`, `find-available-port.js`, `project-api.js` (los 4 tests actuales se conservan), `stop-server-helpers.js` (Linux, `ss`/`ps` falsos) y el arranque de `preview-server.js` y `dev-server.js` como subprocesos.
- S2 — Logging: `version: '0.1.0'` en los cinco `createLogger` de `src/`, con los scopes actuales; `src/` sigue sin `console.*` (A10; rojo antes).
- S3 — Stop scripts: `stop-dev-server.js` y `stop-preview-server.js` reconocen el proceso propio por `spa-server/src/<script>.js`, tanto en la ruta del monorepo como en la instalada; `cwd === projectRoot` no cambia (A9; rojo antes).
- S4 — Metadata de publicación: `0.1.0`, sin `private`, `author`, `keywords`, `repository.directory`, `files: ["src", "types", "README.md", "LICENSE"]`, `publishConfig.access`, `exports` sin cambios, `dependencies` con `workspace:*` y `catalog:`, `engines.node` se queda, sin `devDependencies`.
- S5 — `LICENSE` ISC 2026 byte-idéntica a la de `vanilla-spa-core`, `README.md` (exports, CLI, entorno, consumidor y dependencias) y `CHANGELOG.md` con la entrada `0.1.0`, fuera de `files`.
- S6 — Tarball verificado: pack con destino en `/tmp`, `tar -tzf` contra los trece archivos, dependencias reescritas en el `package.json` del tarball, dry-run e instalación fuera del repo con arranque y parada reales; el demo y el build de los dos motores sin cambios.
- S7 — Docs y cierre: `references/arquitectura/01-publicacion-npm-y-starter.md`, `AGENTS.md`, `README.md` y `specs/02-spa-server.md` actualizados; spec en `Implementada`, ODD cerrado con evidencia y `pnpm test` de la raíz en verde.

## Tasks

- [x] T1 — S1-S7 — inline — rama, spec, plan y ODD.
- [ ] T2 — S1 — inline — suite de caracterización (A1–A8 verdes; A9 y A10 rojos).
- [ ] T3 — S2 — inline — versión del logger a `0.1.0`.
- [ ] T4 — S3 — inline — fragmento de los stop scripts para la ruta instalada.
- [ ] T5 — S4, S5 — inline — metadata, `LICENSE`, `README.md` y `CHANGELOG.md`.
- [ ] T6 — S6 — inline — pack, auditoría del tarball, dry-run e instalación fuera del repo.
- [ ] T7 — S7 — inline — docs, verificación completa y cierre.

## Log

- L1 (2026-12-20, pedido original, verbatim):

```text
Arrancamos la SPEC 22: caracterización y publicación de @antonydevtech/spa-server.

    Lee primero:
    - AGENTS.md (forma de trabajo ODD)
    - specs/21-publicacion-spa-loading-effect.md y references/plan/21-publicacion-spa-loading-effect.md (modelo a espejar)
    - references/docs/como-hacer-una-release.md (publicación, tag y release)
    - packages/spa-server/ (estado actual del paquete)

    Reglas:
    - Pará en cada T#: dejame la tarea cerrada, el Risk line y el commit sugerido, y esperá.
    - No commitees salvo que te lo pida.
    - Spec primero, rama nueva desde main, plan en references/plan/22-*.md y seguimiento en odd/tasks/22-*.md + mirror en Engram.
    - Las lentes de review ya están configuradas en kimi-k3.1-pro / max; la review va sobre el rango commiteado después de commitear.

    Empezá por T1 (rama, spec, plan y ODD) y parate ahí.
```

- L2 (2026-12-20, T1): rama `feat/spa-server-publicacion-npm` desde `main` limpio (`185ca7f`). Creados `specs/22-publicacion-spa-server.md`, `references/plan/22-publicacion-spa-server.md` y este ODD. Decisiones D1–D7 en la spec (suite sin `jsdom`, versión del logger `0.1.0`, fragmento de stop scripts para la ruta instalada, `CHANGELOG.md` fuera de `files`, `exports` sin cambios, demo sin cambios, sin `"types"`). Sin commit; el dueño revisa.
