# ODD — SPEC 21 Caracterización, logging y publicación de `@antonydevtech/spa-loading-effect@0.1.0`

Objetivo, alcance y criterios: `specs/21-publicacion-spa-loading-effect.md` (fuente de verdad, no se copia aquí).
Plan: `references/plan/21-publicacion-spa-loading-effect.md`.
Rama: `feat/spa-loading-effect-publicacion-npm`. Entrega: el usuario revisa y commitea. Verificación: `pnpm --filter @antonydevtech/spa-loading-effect test`, `pnpm test`, pack + `tar -tzf`, `publish --dry-run --access public`, instalación del `.tgz` fuera del repo y `pnpm build` con los dos motores.

## Specs

- S1 — Suite de caracterización: `node --test 'test/*.test.js'` con `jsdom`, helper de DOM propio, timers simulados y espía de consola; A1–A7 congelan el comportamiento observable de `effectLoadingPage()`.
- S2 — Logging: los siete `console.*` pasan a `@antonydevtech/dev-logger` con scope `spa-loading-effect/effect-loading-page` y versión `0.1.0`; separadores fuera; `banner`, `warn` y `error` con los mismos textos; dependencia `workspace:*` y `pnpm install`.
- S3 — Metadata de publicación: `0.1.0`, sin `private`, `author`, `keywords`, `repository.directory`, `files`, `publishConfig.access`, `scripts.test`, `jsdom` como `devDependency`, `engines.node` se queda.
- S4 — `LICENSE` ISC 2026 byte-idéntico al de `vanilla-spa-core` y `README.md` con export, DOM, eventos, CSS fuera del paquete y dependencia.
- S5 — Tarball verificado: pack, `tar -tzf` contra la lista esperada, dry-run e instalación fuera del repo; el demo y el build de los dos motores sin cambios de contrato.
- S6 — Docs y cierre: plan viejo de publicación actualizado, spec en `Implementada`, ODD cerrado con evidencia y `pnpm test` de la raíz con el filtro nuevo en verde.

## Tasks

- [x] T1 — S1-S6 — inline — rama, spec, plan y ODD.
- [x] T2 — S1 — inline — suite de caracterización (helper de DOM, A1–A7, script `test`, filtro en la raíz).
- [x] T3 — S2 — inline — migración a `dev-logger` y dependencia.
- [x] T4 — S3, S4 — inline — metadata, `LICENSE` y `README.md`.
- [x] T5 — S5 — inline — pack, auditoría del tarball, dry-run e instalación fuera del repo.
- [x] T6 — S6 — inline — docs, verificación completa y cierre.

## Log

- L1 (2026-12-20, pedido original, verbatim):

```text
Mira a ver por donde nos quedemos en la sesion anterior,
 que creo hay que arrancar la "spa-loading-effect".
```

- L2 (2026-12-20, decisión del dueño, verbatim): ante la pregunta "¿Qué hacemos con los 7 console.* crudos de spa-loading-effect?" eligió **"Migrar a dev-logger en la SPEC 21"**: agrega `@antonydevtech/dev-logger` como dependencia del paquete y alinea el logging con `vanilla-spa-core` y `spa-server` antes de publicar.
- L3 (2026-12-20, T1): rama `feat/spa-loading-effect-publicacion-npm` desde `main` limpio (`cc25a87`). Creados `specs/21-publicacion-spa-loading-effect.md`, `references/plan/21-publicacion-spa-loading-effect.md` y este ODD. Decisiones D1–D5 en la spec. Sin commit; el dueño revisa.
- L4 (2026-12-20, T2): suite de caracterización. Creados `packages/spa-loading-effect/test/helpers/dom.js` (jsdom + `requestAnimationFrame` encolado) y `test/effect-loading-page.test.js` con A1–A7, timers simulados (`t.mock.timers`) y espía de consola. Primer corrida: **A1–A6 verdes** (congelan el comportamiento actual) y **A7 rojo** (`console.log('\n')` ×2 como separadores). `jsdom` como `devDependency`, script `test` en el paquete y filtro nuevo en el `pnpm test` de la raíz.
- L5 (2026-12-20, T3): migración a `dev-logger`. `createLogger({ scope: 'spa-loading-effect/effect-loading-page', version: '0.1.0' })` a nivel de módulo; dos separadores fuera, header a `log.banner('cargado')`, los cuatro avisos a `log.error`/`log.warn` con los mismos textos. `grep console.` en `src/` sin coincidencias; 7/7 verdes.
- L6 (2026-12-20, T4): metadata, `LICENSE` y `README.md`. `package.json` a `0.1.0` sin `private`, con `author`, `keywords`, `repository.directory`, `files` (`src`, `types`, `README.md`, `LICENSE`), `publishConfig.access: public`, `engines.node` y `devDependencies.jsdom`; `LICENSE` ISC 2026 copiada de `vanilla-spa-core` (`cmp` sin diferencias).
- L7 (2026-12-20, T5): pack, auditoría e instalación fuera del repo. `tar -tzf` lista exactamente los siete archivos; el `package.json` del tarball lleva `version` `0.1.0` y `dev-logger` reescrito a `0.1.1`. `publish --dry-run --access public` sin git checks (el árbol está sin commitear) exit 0. Instalación del `.tgz` en un `mktemp -d` fuera del repo: `dev-logger@0.1.1` instalado, `import` del paquete resuelve y el efecto corre (banner con scope y versión, `layout fade-in`, `loader fade-out`). `.tgz` borrado.
- L8 (2026-12-20, T6 y verificación): `pnpm test` de la raíz 84/84 en siete filtros (11+4+5+20+12+25+7), `pnpm typecheck` en el baseline de 1296 errores con 0 en el paquete, `SPA_ENGINE=jquery pnpm build` y `SPA_ENGINE=vanilla pnpm build` exit 0 con `dist/app/framework/spa-loading-effect/effect-loading-page.js` y el import map intacto, `git diff --check` limpio. Verificación independiente (`gentle-ai-verify`) señaló: A4 sin comprobar el DOM completo, A7 sin comprobar el scope en las salidas warn/error, contradicciones en el plan viejo y menciones de publicación desactualizadas en `AGENTS.md`/`README.md`/`scriptsDoc`. Aplicado: aserciones de scope en A3–A6, `document.body.innerHTML` intacto en A4, plan viejo corregido, listas de paquetes publicables y de suites actualizadas. Los banners de los dos archivos de `types/` se normalizaron a la convención (tres líneas de igual longitud). `Risk: item 5` (publicación npm y dependencia nueva).
- L9 (2026-12-20, cierre): spec en `Implementada`, T1–T6 cerradas, plan viejo con deltas y checklist, publish real pendiente del dueño. Sin commit; el dueño revisa y commitea.
