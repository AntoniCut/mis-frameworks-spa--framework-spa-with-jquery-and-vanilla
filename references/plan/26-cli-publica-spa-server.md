# Plan — CLI pública de `@antonydevtech/spa-server` (0.1.1)

> Estado: implementado, publicado y con release (2026-12-27)
> Spec: `specs/26-cli-publica-spa-server.md`
> Rama: `feat/cli-publica-spa-server`

## Contexto

`@antonydevtech/spa-server@0.1.0` no declara `bin`. El spike consumidor usa rutas físicas a `node_modules/@antonydevtech/spa-server/src/{dev,preview,stop-dev,stop-preview}-server.js`. Invocar los exports con `node -e` hace que el servidor arranque pero el stop lo rechace (eval prohibido y sólo se aceptan las rutas `packages/spa-server/src/...` o `node_modules/@antonydevtech/spa-server/src/...`).

## Decisión

- Declarar cuatro bins en `package.json`: `spa-server-dev`, `spa-server-stop-dev`, `spa-server-preview`, `spa-server-stop-preview`.
- Añadir shebang `#!/usr/bin/env node` (primera línea, antes del banner) y permiso de ejecución a los cuatro entrypoints.
- En los stop scripts, aceptar el bin `node_modules/.bin/spa-server-dev` / `spa-server-preview` además de las dos rutas viejas, resolviendo symlinks con `realpath` para cubrir pnpm (`node_modules/.bin` → `.pnpm`), manteniendo `cwd === projectRoot` y el rechazo de eval y procesos ajenos.
- Preparar `0.1.1`: bump de `package.json`, logger a `0.1.1`, `CHANGELOG.md`, `README.md` con uso para consumidores y referencias internas.

## Estructura

```text
packages/spa-server/
  package.json                    (version 0.1.1 + bin de los cuatro entrypoints)
  CHANGELOG.md                    (entrada 0.1.1)
  README.md                       (versión 0.1.1 y uso con bins para consumidores)
  src/
    dev-server.js                 (shebang + modo ejecutable)
    preview-server.js             (shebang + modo ejecutable)
    stop-dev-server.js            (shebang, modo ejecutable, rutas aceptadas con bin)
    stop-preview-server.js        (shebang, modo ejecutable, rutas aceptadas con bin)
    stop-server-helpers.js        (comparación exacta + realpath de symlinks)
  test/
    cli.test.js                   (versión de logger 0.1.1 y casos existentes)
    bin.test.js                   (bins, arranque/parada con bins y symlink pnpm, rechazos)
specs/
  26-cli-publica-spa-server.md
  02-spa-server.md                (actualización SPEC 26: 0.1.1 publicada)
references/plan/26-cli-publica-spa-server.md
odd/tasks/26-cli-publica-spa-server.md
```

## Pasos

**T1 — rama y documentos.** Rama `feat/cli-publica-spa-server`, SPEC 26, plan y ODD.

**T2 — tests primero (RED).** `test/bin.test.js` con: metadata `bin` y shebang/permisos; arranque/parada de un servidor simulado mediante `node_modules/.bin/spa-server-dev` y `.bin/spa-server-preview` (ejecutando el symlink real con shebang); caso pnpm con symlink a `.pnpm/...` y `realpath`; rechazo de un bin de otro proyecto, de un proceso ajeno y de `-e`/`--eval` con la ruta del bin; compatibilidad con las rutas viejas cubierta por `cli.test.js`. Correr `pnpm --filter @antonydevtech/spa-server test` y observar el rojo.

**T3 — implementación.** Shebang + `chmod +x` en los cuatro entrypoints; `bin` en `package.json`; en `stop-server-helpers.js` comparar por ruta exacta y por `realpath` (con la ruta candidata dentro de `projectRoot`); añadir el bin aceptado en `stop-dev-server.js` y `stop-preview-server.js`. Suite verde.

**T4 — documentación y release 0.1.1.** Bump de versión a `0.1.1` en `package.json` y en los cinco `createLogger`; actualizar test A10 a `0.1.1`; `CHANGELOG.md` con la entrada `0.1.1`; `README.md` con uso para consumidores; nota de publicación en `specs/02-spa-server.md`; estado de la spec/plan/ODD.

**T5 — verificación y cierre.** `pnpm --filter @antonydevtech/spa-server test`; `pnpm typecheck` contra baseline; `pnpm --filter @antonydevtech/spa-server pack --pack-destination /tmp` y `tar -tzf`; `publish --dry-run --access public --no-git-checks`; consumidor temporal en `mktemp -d` con el tarball, dev y preview arrancados/parados con bins (exit 0, puerto libre); `git diff --check`. Sin commit.

## Verificación

```bash
pnpm --filter @antonydevtech/spa-server test
pnpm typecheck
pnpm --filter @antonydevtech/spa-server pack --pack-destination /tmp
tar -tzf /tmp/antonydevtech-spa-server-0.1.1.tgz
pnpm --filter @antonydevtech/spa-server publish --dry-run --access public --no-git-checks
git diff --check
```

Más la prueba en un `mktemp -d` fuera del repo con el `.tgz`.

## Riesgos

- **Item 2**: la guarda de propiedad del proceso se amplía a bins y symlinks; tests negativos cubren rutas ajenas, bin de otro proyecto y eval.
- **Item 5**: versión publicable nueva con bins y shebangs; pack, dry-run y consumidor temporal lo cubren antes de que el dueño publique.

## Evidencia de cierre

- **T2 (RED)**: `pnpm --filter @antonydevtech/spa-server test` con `test/bin.test.js`: 64 tests, 58 pass, 6 fail (metadata de bins y los 5 casos de stop por bin, todavía sin shebang/permisos/matcher).
- **T3/T4 (GREEN)**: `pnpm --filter @antonydevtech/spa-server test` **64/64** exit 0; `pnpm typecheck` **1296** totales y **43** en `packages/spa-server` (mismo baseline; 0 en `test/bin.test.js` y 0 nuevos en `stop-server-helpers.js`); `git diff --check` limpio.
- **T5 (tarball)**: `pnpm --filter @antonydevtech/spa-server pack --pack-destination /tmp` exit 0; `antonydevtech-spa-server-0.1.1.tgz` con 13 archivos, los cuatro entrypoints `-rwxr-xr-x`, `bin` y `version: 0.1.1` en el `package.json` del tarball, shebangs `#!/usr/bin/env node` en los cuatro, dependencias reescritas (`dev-logger` 0.1.2, `browser-sync` ^3.0.3, `dotenv` ^16.4.7, `express` ^5.1.0).
- **T5 (dry-run)**: `pnpm --filter @antonydevtech/spa-server publish --dry-run --access public --no-git-checks` exit 0 (`Skip publishing @antonydevtech/spa-server@0.1.1 (dry run)`).
- **T5 (consumidor temporal)**: `mktemp -d` + `npm install /tmp/antonydevtech-spa-server-0.1.1.tgz` (205 paquetes, exit 0); `spa-server-dev` + `spa-server-stop-dev`: listo exit 0, stop exit 0 (`Instancia de desarrollo detenida`), proceso terminado exit 0, puerto libre exit 0; `spa-server-preview --open` (con `xdg-open` falso en `PATH`) + `spa-server-stop-preview`: listo exit 0, stop exit 0 (`Instancia de preview detenida`), proceso terminado exit 0, puerto libre exit 0.
- **Cierre**: PR #47 mergeada en `main` (`0f3f390`); `@antonydevtech/spa-server@0.1.1` publicada en npm (`latest`) por el dueño; tag anotado `spa-server@0.1.1` (`16b32075`, peeled `0f3f3903`) y GitHub Release publicados; revisión nativa `review-369e390577480cd9` aprobada con acknowledgement quemado (advisory no bloqueante `R3-pnpm-bin-not-launched`); documentación de publicación actualizada; prueba en el spike consumidor verificada en `ad883c9` (`spa-server` `0.1.1`, scripts con los bins públicos, sin rutas físicas); `spa-build` intacto.
