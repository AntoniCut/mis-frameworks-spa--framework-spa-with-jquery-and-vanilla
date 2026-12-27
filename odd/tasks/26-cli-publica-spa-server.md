# ODD — SPEC 26 CLI pública de `@antonydevtech/spa-server` (0.1.1)

Objetivo, alcance y criterios: `specs/26-cli-publica-spa-server.md` (fuente de verdad, no se copia aquí).
Plan: `references/plan/26-cli-publica-spa-server.md`.
Rama: `feat/cli-publica-spa-server`. Estado: PR #47 mergeada en `main` (`0f3f390`), `@antonydevtech/spa-server@0.1.1` publicada en npm (`latest`), tag anotado `spa-server@0.1.1` y GitHub Release publicados (2026-12-27). Verificación: tests del paquete, typecheck, pack + `tar -tzf`, `publish --dry-run --access public --no-git-checks`, consumidor temporal en `mktemp -d` y `git diff --check`.

## Specs

- S1 — `packages/spa-server/package.json` declara `bin` con `"spa-server-dev": "./src/dev-server.js"`, `"spa-server-stop-dev": "./src/stop-dev-server.js"`, `"spa-server-preview": "./src/preview-server.js"` y `"spa-server-stop-preview": "./src/stop-preview-server.js"`. Los cuatro entrypoints empiezan con `#!/usr/bin/env node` y tienen permiso de ejecución. El tarball incluye entrypoints, `bin` y shebangs.
- S2 — Los stop scripts reconocen procesos lanzados con los nuevos bins (symlink de `node_modules/.bin` y resolución real de pnpm/node), mantienen compatibilidad con `packages/spa-server/src/<script>.js` y `node_modules/@antonydevtech/spa-server/src/<script>.js`, exigen `cwd === projectRoot` y rechazan procesos ajenos y `-e`/`--eval`.
- S3 — Tests durables en `packages/spa-server/test/` con `node --test` que cubren arranque/parada con bins, compatibilidad con rutas anteriores y rechazo de procesos ajenos/eval; `pnpm --filter @antonydevtech/spa-server test` exit 0.
- S4 — Documentación y release 0.1.1: `README.md` con uso para consumidores, `package.json` en 0.1.1, `CHANGELOG.md` con entrada 0.1.1, logger y referencias internas alineadas.
- S5 — Verificación completa: tests, typecheck sin errores nuevos (baseline 1296 totales, 43 en spa-server), tarball auditado, publish dry-run exit 0, consumidor temporal con dev y preview por bins (exit 0 y puerto libre), `git diff --check` limpio.

## Tasks

- [x] T1 — S1-S5 — inline — rama, spec, plan y ODD.
- [x] T2 — S3 — inline — tests RED de bins y stop.
- [x] T3 — S1, S2 — inline — bins, shebang, permisos y matcher de stop con realpath.
- [x] T4 — S4 — inline — release 0.1.1, README, CHANGELOG y referencias.
- [x] T5 — S5 — inline — verificación completa y cierre.
- [x] T6 — S1-S5 — dueño — publicación de `0.1.1` en npm, tag `spa-server@0.1.1`, GitHub Release y documentación de cierre.

## Log

- L1 (2026-12-27, pedido original, verbatim):

```text
Estoy en el monorepo: /home/antonydev/antonydev-desarrollos/mis-frameworks-spa/framework-spa-with-jquery-and-vanilla

Contexto:
- El spike consumidor está en otro repo (/home/antonydev/antonydev-desarrollos/mis-frameworks-spa/skipe-framework-spa-jquery-vanilla) y no hay que modificarlo en esta tarea.
- El spike usa @antonydevtech/spa-server@0.1.0 en package.json con scripts que apuntan a rutas físicas: node node_modules/@antonydevtech/spa-server/src/{dev-server,preview-server,stop-dev-server,stop-preview-server}.js.
- Al intentar invocar spa-server por sus exports públicos (node --input-type=module -e "import '@antonydevtech/spa-server/dev-server.js'"), el servidor arranca pero `pnpm stop` falla con exit 1: stop-server-helpers.js / isOwnServerCommand() rechaza -e/--eval y sólo acepta argv que ejecutan exactamente packages/spa-server/src/dev-server.js o node_modules/@antonydevtech/spa-server/src/dev-server.js (y equivalentes de preview).
- Objetivo: que un consumidor pueda arrancar y parar dev/preview sin rutas hardcodeadas a node_modules, con una CLI pública de spa-server.

Cambios a hacer en el monorepo (verificá antes el estado de main/rama y seguí las convenciones ODD/AGENTS.md y specs del repo):
1. En packages/spa-server/package.json agregar binarios públicos, por ejemplo:
   "spa-server-dev", "spa-server-stop-dev", "spa-server-preview", "spa-server-stop-preview"
   apuntando a los src correspondientes. Agregar shebang #!/usr/bin/env node y permisos de ejecución a los 4 entrypoints.
2. Adaptar src/stop-server-helpers.js, src/stop-dev-server.js y src/stop-preview-server.js para que reconozcan procesos lanzados mediante los nuevos bins (incluyendo la resolución real de pnpm/node si corresponde), mantengan compatibilidad con las rutas viejas de packages/ y node_modules/, sigan verificando cwd === projectRoot y sigan rechazando procesos ajenos y la invocación con -e/--eval.
3. Agregar tests durables en packages/spa-server/test/ (node --test) que cubran: arranque/parada usando los bins, compatibilidad con las rutas anteriores y rechazo de procesos ajenos/eval. Actualizar el README de packages/spa-server con el uso para consumidores.
4. Si las convenciones del repo lo requieren, preparar la release 0.1.1 (bump de versión, CHANGELOG/README y referencias internas que correspondan). Tener en cuenta que spa-build@0.1.0 pinea spa-server@0.1.0; no hace falta tocar spa-build salvo que el monorepo lo exija.

Verificación obligatoria (pasame comando, exit code y salida decisiva):
- pnpm --filter @antonydevtech/spa-server test → exit 0.
- Typecheck del monorepo sin errores nuevos respecto del baseline del repo.
- pnpm --filter @antonydevtech/spa-server pack --pack-destination /tmp y listar el tarball: deben estar los entrypoints, los bin y los shebangs.
- pnpm --filter @antonydevtech/spa-server publish --dry-run --access public --no-git-checks → exit 0.
- Prueba de consumidor temporal en mktemp -d con el tarball instalado o enlazado: `spa-server-dev` + `spa-server-stop-dev` levantan y detienen el dev-server con exit 0 y puerto libre; `spa-server-preview` + `spa-server-stop-preview` lo mismo (para --open podés usar un xdg-open falso en PATH si querés evitar abrir el navegador).
- git diff --check limpio.

Límites:
- Trabajá sólo en el monorepo; no modifiques el spike ni otros repos (podés leer el spike si necesitás contexto).
- No publiques en npm, no crees tags ni releases; el publish real lo hace el dueño con npm login + 2FA.
- No leas .env ni secretos.
- No commitees, no pushees y no abras PR salvo que te lo pida explícitamente.
- Si aparece una decisión de producto o algo que no cierra, preguntame antes de asumir.
```

- L2 (2026-12-27, T1): `main` limpio en `2c320ba`; rama `feat/cli-publica-spa-server` creada. Baseline verificado: `pnpm --filter @antonydevtech/spa-server test` 58/58 exit 0; `pnpm typecheck` 1296 errores (43 en `packages/spa-server`), exit 2 esperado. Creados SPEC 26, plan 26 y este ODD. Sin commit.
- L3 (2026-12-27, T2): agregado `packages/spa-server/test/bin.test.js` con 6 tests (metadata `bin`/shebang/permisos, arranque/parada con bins dev y preview, layout pnpm con symlink/`realpath`, bin de otro proyecto ajeno, `--input-type=module -e` con la ruta del bin). RED: 64 tests, 58 pass, 6 fail (los 5 de stop fallaban con `EACCES` al ejecutar el bin de parada sin shebang/permiso). Sin commit; el dueño pidió parar en cada paso para revisar.
- L4 (2026-12-27, T3): `package.json` con `bin` para los cuatro entrypoints; shebang `#!/usr/bin/env node` y modo `755` en `dev-server.js`, `preview-server.js`, `stop-dev-server.js` y `stop-preview-server.js`; `stop-server-helpers.js` compara ruta exacta o `realpath` (con la ruta candidata dentro de `projectRoot`); stop scripts suman `node_modules/.bin/spa-server-dev` y `node_modules/.bin/spa-server-preview` manteniendo las rutas antiguas. `pnpm --filter @antonydevtech/spa-server test`: **64/64** exit 0.
- L5 (2026-12-27, T4): versión del paquete y de los cinco `createLogger` a `0.1.1`; A10 actualizado a `0.1.1`; `CHANGELOG.md` con entrada `0.1.1`; `README.md` con sección de uso para consumidores (bins, scripts y advertencia de `-e`/`--eval`); `specs/02-spa-server.md` con actualización SPEC 26; `references/arquitectura/01-publicacion-npm-y-starter.md` con nota de bins preparados. `pnpm typecheck`: 1296 totales / 43 en `spa-server` (sin errores nuevos).
- L6 (2026-12-27, T5): verificación completa. `pnpm --filter @antonydevtech/spa-server test` 64/64 exit 0; `pnpm typecheck` 1296/43 (baseline); `pack --pack-destination /tmp` exit 0, tarball de 13 archivos con entrypoints `-rwxr-xr-x`, `bin` y shebangs; `publish --dry-run --access public --no-git-checks` exit 0 (`Skip publishing @antonydevtech/spa-server@0.1.1 (dry run)`); consumidor temporal en `mktemp -d` con el `.tgz`: `npm install` 205 paquetes exit 0, dev y preview listos, `spa-server-stop-dev`/`spa-server-stop-preview` exit 0 con instancia detenida, proceso terminado y puerto libre; `git diff --check` limpio. Sin commit, push, tag, release ni publish real; spike y `spa-build` intactos. Detenido a la espera de revisión del dueño.
- L7 (2026-12-27, cierre T6): PR #47 mergeada en `main` = `0f3f390`; `@antonydevtech/spa-server@0.1.1` publicada en npm (`latest`) por el dueño; tag anotado `spa-server@0.1.1` (`16b32075`, peeled `0f3f3903`) pusheado y GitHub Release `spa-server@0.1.1` publicado (no draft/prerelease). Revisión nativa `review-369e390577480cd9` aprobada con acknowledgement quemado; advisory no bloqueante `R3-pnpm-bin-not-launched` queda como trabajo posterior. La página de npmjs.com muestra el fallo de README de la incidencia activa de npm (`npm/cli#10570`) aunque registry y tarball tienen README y `readmeFilename` correctos. Documentación actualizada: `references/docs/02-comandos-para-publicar-en-npm.md` (`spa-server` `0.1.1`), `specs/26`, plan 26, `specs/02`, arquitectura y CHANGELOG de `0.1.1` como publicada. Prueba en el spike consumidor verificada en `ad883c9` (`skipe-framework-spa-jquery-vanilla`): `@antonydevtech/spa-server` `0.1.1`, scripts con los bins públicos, sin rutas físicas a `node_modules/@antonydevtech/spa-server/src/` y `pnpm-workspace.yaml` con la exclusión de `0.1.1`.
