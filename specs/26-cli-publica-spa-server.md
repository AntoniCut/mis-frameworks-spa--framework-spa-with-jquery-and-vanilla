# SPEC 26 — CLI pública de `@antonydevtech/spa-server` (0.1.1)

> **Estado:** Implementada y publicada
> **Publicación:** publicada en npm como `@antonydevtech/spa-server@0.1.1` el 2026-12-27 (PR #47 mergeada en `0f3f390`); tag `spa-server@0.1.1` y GitHub Release publicados.
> **Depende de:** SPEC 22 implementada (`specs/22-publicacion-spa-server.md`)
> **Fecha:** 2026-12-27
> **Objetivo:** que un consumidor pueda arrancar y parar dev/preview sin rutas hardcodeadas a `node_modules`, mediante binarios públicos de `spa-server`, y que los stop scripts reconozcan instancias lanzadas con esos binarios.

## Por qué existe

El spike consumidor usa `@antonydevtech/spa-server@0.1.0` con scripts que apuntan a rutas físicas:

```text
node node_modules/@antonydevtech/spa-server/src/{dev-server,preview-server,stop-dev-server,stop-preview-server}.js
```

Al invocar el paquete por sus exports públicos con `node --input-type=module -e "import '@antonydevtech/spa-server/dev-server.js'"`, el servidor arranca pero `pnpm stop` falla con exit 1: `stop-server-helpers.js` / `isOwnServerCommand()` rechaza `-e`/`--eval` y sólo acepta argv que ejecutan exactamente `packages/spa-server/src/dev-server.js` o `node_modules/@antonydevtech/spa-server/src/dev-server.js` (y equivalentes de preview). Hace falta una CLI pública instalada en `node_modules/.bin` y compatible con la resolución real de pnpm/node.

## Alcance

**Entra:**

- `packages/spa-server/package.json`: binarios públicos `spa-server-dev`, `spa-server-stop-dev`, `spa-server-preview` y `spa-server-stop-preview` apuntando a los `src` correspondientes.
- Shebang `#!/usr/bin/env node` y permisos de ejecución en los cuatro entrypoints.
- `src/stop-server-helpers.js`, `src/stop-dev-server.js` y `src/stop-preview-server.js`: reconocer procesos lanzados mediante los nuevos bins (incluida la resolución real de pnpm/node, por ejemplo symlinks de `node_modules/.bin` hacia `.pnpm`), mantener compatibilidad con las rutas viejas del monorepo y de `node_modules/@antonydevtech/spa-server/`, seguir verificando `cwd === projectRoot` y rechazar procesos ajenos y la invocación con `-e`/`--eval`.
- Tests durables en `packages/spa-server/test/` con `node --test` que cubran arranque/parada mediante los bins, compatibilidad con las rutas anteriores y rechazo de procesos ajenos/eval.
- `packages/spa-server/README.md` con el uso para consumidores.
- Preparación de la release `0.1.1`: bump de versión, `CHANGELOG.md`, versión de logger y referencias internas.

**No entra:**

- Modificar el spike ni otros repos.
- Publicar en npm, crear tags o releases; el publish real lo hace el dueño con npm login y 2FA.
- Leer `.env` ni secretos.
- Commitear, pushear o abrir PR.
- Tocar `spa-build` salvo que el monorepo lo exija (su `workspace:*` a `spa-server` se reescribe al empaquetar).
- Soportar Windows o macOS en los stop scripts (`ss`, `ps` y `/proc` siguen siendo Linux).

## Specs

- **S1** — Binarios públicos: `packages/spa-server/package.json` declara `bin` con `"spa-server-dev": "./src/dev-server.js"`, `"spa-server-stop-dev": "./src/stop-dev-server.js"`, `"spa-server-preview": "./src/preview-server.js"` y `"spa-server-stop-preview": "./src/stop-preview-server.js"`. Los cuatro entrypoints empiezan con `#!/usr/bin/env node` y tienen permiso de ejecución. El tarball incluye los bins y los shebangs (`pnpm --filter @antonydevtech/spa-server pack --pack-destination /tmp` y `tar -tzf`).
- **S2** — Stop scripts: reconocen procesos lanzados mediante `spa-server-dev` y `spa-server-preview` (incluido el symlink de `node_modules/.bin` y la resolución real de pnpm/node), mantienen compatibilidad con `packages/spa-server/src/<script>.js` y `node_modules/@antonydevtech/spa-server/src/<script>.js`, siguen exigiendo `cwd === projectRoot`, y rechazan procesos ajenos y la invocación con `-e`/`--eval`. El bin no ejecuta código en línea: el script ejecutado debe ser una ruta aceptada del proyecto.
- **S3** — Tests durables con `node --test`: arranque/parada usando los bins, compatibilidad con las rutas anteriores y rechazo de procesos ajenos/eval. `pnpm --filter @antonydevtech/spa-server test` sale con exit 0.
- **S4** — Documentación y release `0.1.1`: `README.md` de `packages/spa-server` documenta el uso para consumidores; `package.json` en `0.1.1`; `CHANGELOG.md` con la entrada `0.1.1`; `createLogger` y referencias internas alineadas con `0.1.1`.
- **S5** — Verificación completa: tests del paquete, typecheck sin errores nuevos respecto del baseline (1296 totales, 43 en `spa-server`), tarball auditado, `publish --dry-run --access public --no-git-checks` exit 0, consumidor temporal en `mktemp -d` con dev y preview arrancados/parados por bins (exit 0 y puerto libre), y `git diff --check` limpio.

## Plan de implementación

`references/plan/26-cli-publica-spa-server.md`.

## Criterios de aceptación

- [x] `pnpm --filter @antonydevtech/spa-server test` → exit 0.
- [x] Typecheck del monorepo sin errores nuevos respecto del baseline del repo.
- [x] `pnpm --filter @antonydevtech/spa-server pack --pack-destination /tmp` y listado del tarball con entrypoints, `bin` y shebangs.
- [x] `pnpm --filter @antonydevtech/spa-server publish --dry-run --access public --no-git-checks` → exit 0.
- [x] Consumidor temporal en `mktemp -d` con el tarball: `spa-server-dev` + `spa-server-stop-dev` levantan y detienen el dev-server con exit 0 y puerto libre; `spa-server-preview` + `spa-server-stop-preview` lo mismo.
- [x] `git diff --check` limpio.

## Decisiones

- **D1** — La identidad del proceso se sigue decidiendo por `argv` exacto leído de `/proc/<pid>/cmdline`; se añade resolución de `realpath` para aceptar el symlink del bin (`.bin/spa-server-dev` → `node_modules/@antonydevtech/spa-server/src/dev-server.js` o la ruta real de pnpm), manteniendo la comparación exacta contra las rutas aceptadas del proyecto. Un proceso con `-e`/`--eval` o una ruta fuera del proyecto sigue siendo ajeno.
- **D2** — Los bins de parada (`spa-server-stop-dev` y `spa-server-stop-preview`) ejecutan los stop scripts existentes; sólo los bins de servidor (`spa-server-dev` y `spa-server-preview`) forman parte de las rutas aceptadas por los stop scripts.
- **D3** — La versión de logger sube a `0.1.1` en los cinco `createLogger`, igual que la versión del paquete, como establece la SPEC 22.
- **D4** — No se toca `spa-build` ni los scripts del demo: el `workspace:*` de `spa-build` se reescribe al empaquetar y `spa-server@0.1.1` se publicó el 2026-12-27.

## Riesgos

- **Item 2** (security): la guarda de propiedad del proceso decide qué proceso se termina; ampliarla a bins y symlinks exige mantener el rechazo de procesos ajenos, `-e`/`--eval` y `cwd` distinto de `projectRoot`. Mitigación: tests negativos de rutas señuelo, bin de otro proyecto y eval.
- **Item 5** (delivery/environment): nueva versión publicable en npm con `bin` y shebangs. Mitigación: pack, auditoría del tarball, dry-run y consumidor temporal fuera del repo; el publish real lo hace el dueño.

## Resultado

Implementada y publicada (PR #47 mergeada en `0f3f390`):

- `package.json` en `0.1.1` con `bin` para los cuatro entrypoints; shebang y modo `755` en `dev-server.js`, `preview-server.js`, `stop-dev-server.js` y `stop-preview-server.js`; logger de los cinco archivos en `0.1.1`.
- `stop-server-helpers.js` acepta la ruta exacta o el `realpath` de rutas dentro de `projectRoot` contra las rutas aceptadas; `stop-dev-server.js` y `stop-preview-server.js` suman `node_modules/.bin/spa-server-dev` y `node_modules/.bin/spa-server-preview` manteniendo las rutas antiguas, `cwd === projectRoot` y el rechazo de procesos ajenos y `-e`/`--eval`.
- `test/bin.test.js` (6 tests nuevos): metadata `bin`/shebang/permisos, arranque y parada con bins de dev y preview, layout pnpm con symlink y `realpath`, rechazo de bin de otro proyecto y rechazo de `--input-type=module -e` con la ruta del bin.
- Verificación: `pnpm --filter @antonydevtech/spa-server test` **64/64** exit 0 (RED previo 58/64); `pnpm typecheck` **1296** total y **43** en `spa-server` (mismo baseline, 0 errores nuevos); `pack --pack-destination /tmp` exit 0 con 13 archivos, entrypoints `-rwxr-xr-x`, `bin` en `package.json` y los cuatro shebangs; `publish --dry-run --access public --no-git-checks` exit 0 (`Skip publishing @antonydevtech/spa-server@0.1.1 (dry run)`); consumidor temporal en `mktemp -d` con el `.tgz`: `npm install` 205 paquetes exit 0, dev listo y `spa-server-stop-dev` exit 0 con instancia detenida, proceso terminado y puerto libre, preview con `--open` y `spa-server-stop-preview` exit 0 con instancia detenida, proceso terminado y puerto libre; `git diff --check` limpio.
- Publicación y release: `@antonydevtech/spa-server@0.1.1` en npm (`latest`); tag anotado `spa-server@0.1.1` (16b32075, peeled `0f3f3903`) y GitHub Release `spa-server@0.1.1` publicados. Revisión nativa `review-369e390577480cd9` aprobada y acknowledgement quemado, con el advisory no bloqueante `R3-pnpm-bin-not-launched` como trabajo posterior. La página de npmjs.com muestra el fallo de README de la incidencia activa de npm (`npm/cli#10570`) aunque el registry y el tarball tienen el README y `readmeFilename` correctos. La prueba en el spike consumidor quedó verificada en `ad883c9` (`skipe-framework-spa-jquery-vanilla`): `spa-server` `0.1.1`, scripts con los bins públicos, sin rutas físicas a `node_modules/@antonydevtech/spa-server/src/` y con `0.1.1` en `minimumReleaseAgeExclude`.
