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
- [x] T2 — S1 — delegado a `gentle-ai-worker` — suite de caracterización (A1–A8 verdes; A9 y A10 rojos).
- [x] T3 — S2 — inline — versión del logger a `0.1.0`.
- [x] T4 — S3 — inline — fragmento de los stop scripts para la ruta instalada.
- [x] T5 — S4, S5 — inline — metadata, `LICENSE`, `README.md` y `CHANGELOG.md`.
- [x] T6 — S6 — inline — pack, auditoría del tarball, dry-run e instalación fuera del repo.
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
- L3 (2026-12-20, decisión del dueño): T1 commiteado. Ante la duda explícita sobre D3 (arreglo del fragmento de los stop scripts), el dueño eligió **mantener D3 en la SPEC 22**: T4 cambia el fragmento a `spa-server/src/<script>.js` y A9 prueba la ruta del monorepo y la instalada, para que `0.1.0` salga con el stop funcionando. Sin cambios en la spec.
- L4 (2026-12-20, T2): suite de caracterización delegada a `gentle-ai-worker`. Creados `test/site-base.test.js` (A1, A2), `test/engine-shell.test.js` (A3), `test/find-available-port.test.js` (A4), `test/stop-server-helpers.test.js` (A6, saltea fuera de Linux o sin `ss`/`ps`), `test/cli.test.js` (A7–A10) y `test/helpers/fake-process-bin.js` (`ss`/`ps` falsos en un `PATH` temporal); `test/project-api.test.js` queda intacto (A5). `packages/spa-server/package.json`: `scripts.test` pasa de `node --test` a `node --test 'test/*.test.js'` porque el runner pelado ejecuta `test/helpers/` como tests. Dos corridas seguidas: **47 tests, 44 pass, 3 fail**; los 3 rojos son exactamente los esperados por T3/T4: `stop-preview-server detiene la instancia lanzada desde la ruta instalada`, `stop-dev-server detiene la instancia lanzada desde la ruta instalada` y `los cinco createLogger usan version 0.1.0 con su scope`. Sin `src/` tocado, sin procesos huérfanos ni temporales en el worktree. Desvío documentado en la spec: con `DEV_SERVER_PORT=abc`, `Number('abc')` da `NaN` y el mensaje real es `DEV_SERVER_PORT no es un puerto válido (NaN). Usa un entero entre 1 y 65535.`; A8 y el plan quedaron corregidos.
- L5 (2026-12-20, T2 cerrada): suite en verde salvo los rojos esperados; sin commit, el dueño revisa.
- L6 (2026-12-20, T2, corrección de tipos): el dueño señaló diagnósticos de `tsc` en los tests nuevos (`packages/spa-server/test` está en el `include` de `jsconfig.json`). Corregido: `chunks`, `servers` y `messages` con `@type` (`string[]`, `net.Server[]`,`string[]`); los `assert.throws`/`assert.rejects` con callback `(error)` (`unknown`) pasan a `{ message: ... }` (Node compara el mensaje por igualdad estricta); `globalThis.document` simulado con `Reflect.set`/`Reflect.deleteProperty`; el `'abc'` de A4 con doble cast a `number`; y `createFakeProcessBin`, `startScript` y `runStopScript` reciben `options` y desestructuran adentro (el `@param ... options` no aplicaba con la desestructuración en la firma). Evidencia: `tsc -p jsconfig.json --noEmit` → **0** errores en `packages/spa-server/test`, total **1296** (baseline de `AGENTS.md`, los 43 de `packages/spa-server/src` son los previos); `pnpm --filter @antonydevtech/spa-server test` sigue en 47/44/3.
- L7 (2026-12-20, T3): `version: '0.0.0'` → `'0.1.0'` en los cinco `createLogger` (`dev-server.js`, `preview-server.js`, `stop-dev-server.js`, `stop-preview-server.js`, `stop-server-helpers.js`); scopes sin cambios y `package.json` sigue en `0.0.0` hasta T5. `pnpm --filter @antonydevtech/spa-server test`: **47 tests, 45 pass, 2 fail** (A10 verde; quedan rojos solo los dos de A9 ruta instalada, que arregla T4). `tsc -p jsconfig.json --noEmit`: **1296** (baseline), sin errores nuevos. `git diff --check` limpio.
- L8 (2026-12-20, T4): `DEV_SERVER_SCRIPT` y `PREVIEW_SERVER_SCRIPT` pasan de `packages/spa-server/src/<script>.js` a `spa-server/src/<script>.js`, subcadena común a la ruta del monorepo y a `node_modules/@antonydevtech/spa-server/src/<script>.js`; la regla `cwd === projectRoot` no cambia. `pnpm --filter @antonydevtech/spa-server test`: **47 tests, 47 pass, 0 fail** (A9 y A10 verdes). `tsc -p jsconfig.json --noEmit`: **1296** (baseline). `git diff --check` limpio.
- L9 (2026-12-20, T5): `packages/spa-server/package.json` a `0.1.0`, sin `private`, con `author`, `keywords`, `description` nueva (sin "piloto del workspace"), `repository.directory: packages/spa-server`, `files: ["src", "types", "README.md", "LICENSE"]`, `publishConfig.access: public`; `exports`, `scripts.test`, `engines.node` y `dependencies` (`workspace:*` + tres `catalog:`) sin cambios. `LICENSE` ISC 2026 copiada de `vanilla-spa-core` (`cmp` sin diferencias). `README.md` con módulos, entradas CLI, variables de entorno, lo que espera del proyecto consumidor, tipos y licencia; `CHANGELOG.md` con la entrada `0.1.0` del 2026-12-20 y fuera de `files`. `pnpm --filter @antonydevtech/spa-server test`: **47/47**; `tsc`: **1296** (baseline); `git diff --check` limpio.
- L10 (2026-12-20, T5, verificación independiente): `gentle-ai-verify` (Risk: item 5) dio S4 cumplido y S5 no cumplido por tres hallazgos en el README: (1) faltaba `app/` entre los requisitos del consumidor, (2) `spa.config.js` no se puede omitir poniendo `SPA_ENGINE` (el dev server lo importa siempre; la variable solo gana sobre `engine`), (3) la API se monta en `{SITE_BASE}/api`, no en `/api` a secas. Los tres aplicados en `packages/spa-server/README.md`. Confirmó metadata, `exports` y dependencias idénticas a `HEAD`, `LICENSE` byte-idéntica, `CHANGELOG` fuera de `files`, 47/47 tests y 1296 de `tsc` (0 en `test/`, 43 previos en `src/`). Sin commit, el dueño revisa.
- L11 (2026-12-20, T6): pack con destino en `/tmp` → `tar -tzf` lista **13 archivos** (9 `src/*.js`, `types/spa-server-package.d.ts`, `package.json`, `README.md`, `LICENSE`; sin `test/`, `CHANGELOG.md`, `node_modules` ni `.tgz`). El `package.json` del tarball lleva `version` `0.1.0` y las dependencias reescritas: `@antonydevtech/dev-logger` `0.1.1`, `browser-sync` `^3.0.3`, `dotenv` `^16.4.7`, `express` `^5.1.0` (ningún `catalog:` ni `workspace:*`). `publish --dry-run --access public --no-git-checks`: exit 0 (`Skip publishing @antonydevtech/spa-server@0.1.0 (dry run)`; `--no-git-checks` porque la rama es de trabajo). Instalación del `.tgz` en un `mktemp -d` fuera del repo: `npm install` trae 205 paquetes con `@antonydevtech/dev-logger@0.1.1`; `import` de `@antonydevtech/spa-server/site-base.js` da `base="/framework-spa-with-jquery-and-vanilla"` y `engine-shell.js` resuelve `normalizeEngine`/`resolveConfiguredEngine`/`resolveEngineShell`; el `preview-server.js` instalado sirvió `dist/index.html` en `/` y en `/ruta-desconocida` (200) con `[spa-server/preview-server] Preview disponible en …`; el `stop-preview-server.js` instalado lo detuvo con `[spa-server/stop-server-helpers] Instancia de preview detenida. PID: 75349.`, exit 0 y proceso terminado (valida D3/T4 de punta a punta sobre el paquete instalado). `.tgz` y temporales borrados. Suite: 47/47. Nota: `package.json` de la raíz tiene un cambio ajeno sin commitear (`jUuery UI` → `jQuery UI` en `keywords`); no se tocó.
