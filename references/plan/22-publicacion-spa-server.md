# Plan — Caracterización y publicación de `@antonydevtech/spa-server@0.1.0`

> Estado: implementado y publicado (2026-12-20)
> Spec: `specs/22-publicacion-spa-server.md`
> Rama: `feat/spa-server-publicacion-npm`

## Contexto

`spa-server` es el runtime local del monorepo: cuatro scripts de consola (`dev-server.js`, `preview-server.js`, `stop-dev-server.js`, `stop-preview-server.js`) y tres módulos que consumen `spa-build` y `src/` (`site-base.js`, `engine-shell.js`, `find-available-port.js`, más `project-api.js` y `stop-server-helpers.js` como apoyo). Hoy está en `0.0.0`, `private: true`, sin tests salvo los 4 de `test/project-api.test.js`, sin `README`, `LICENSE` ni `CHANGELOG`, sin `files` ni `publishConfig`. El logging ya está migrado a `@antonydevtech/dev-logger` (SPEC 15) pero con `version: '0.0.0'`. Los stop scripts reconocen su proceso por `packages/spa-server/src/<script>.js`, ruta que no existe cuando el paquete se instala desde npm.

Ya se publicaron `dev-logger`, `jquery-spa-core`, `vanilla-spa-core` y `spa-loading-effect`; el orden acordado sigue con `spa-server` y al final `spa-build`.

## Decisión

Dos unidades en una sola rama, espejo de la SPEC 21:

- **22a — caracterización + ajustes**: suite `node --test` sin dependencia nueva que congela el comportamiento observable de los módulos exportados y de los scripts CLI, subida de la versión del logger a `0.1.0` y arreglo de los stop scripts para reconocer la ruta instalada (D3).
- **22b — publicación**: metadata `0.1.0`, `LICENSE`, `README.md`, `CHANGELOG.md`, pack + auditoría del tarball + instalación fuera del repo. El publish real lo corre el dueño.

## Estructura

```text
packages/spa-server/
  package.json                     (metadata 0.1.0 + files + publishConfig + repository)
  LICENSE                          (ISC 2026, byte-idéntica a la de vanilla-spa-core)
  README.md                        (exports, entradas CLI, entorno, consumidor, dependencias)
  CHANGELOG.md                     (entrada 0.1.0, fuera de files)
  src/
    dev-server.js                  (solo version del logger)
    preview-server.js              (solo version del logger)
    stop-dev-server.js             (version del logger + fragmento del script)
    stop-preview-server.js         (version del logger + fragmento del script)
    stop-server-helpers.js         (solo version del logger)
    engine-shell.js                (sin cambios)
    find-available-port.js         (sin cambios)
    project-api.js                 (sin cambios)
    site-base.js                   (sin cambios)
  test/
    project-api.test.js            (se conserva)
    site-base.test.js              (A1, A2)
    engine-shell.test.js           (A3)
    find-available-port.test.js    (A4)
    stop-server-helpers.test.js    (A6)
    cli.test.js                    (A7–A9, A10)
    helpers/fake-process-bin.js    (ss y ps falsos en un directorio temporal)
  types/                           (sin cambios)
```

Fuera de la carpeta: `references/arquitectura/01-publicacion-npm-y-starter.md`, `AGENTS.md`, `README.md` y `specs/02-spa-server.md` (se actualizan al estado real).

## Pasos

**T1 — rama y documentos.** Rama `feat/spa-server-publicacion-npm`, SPEC 22, este plan y `odd/tasks/22-publicacion-spa-server.md` con mirror en Engram.

**T2 — suite de caracterización.** `test/site-base.test.js` (A1, A2) con import por URL con query para tener instancia nueva y `document` simulado; `test/engine-shell.test.js` (A3); `test/find-available-port.test.js` (A4); `test/stop-server-helpers.test.js` (A6, Linux, con las herramientas reales `ss`/`ps` y listeners locales; se saltea fuera de Linux o si faltan las herramientas); `test/cli.test.js` (A7–A9, A10) con subprocesos, proyecto temporal, `ss`/`ps` falsos en un `PATH` temporal y puertos efímeros. Se conserva `test/project-api.test.js` (A5). El script `test` del paquete pasa de `node --test` a `node --test 'test/*.test.js'` (igual que `vanilla-spa-core` y `spa-loading-effect`) para que el runner no ejecute `test/helpers/` como tests; el filtro de la raíz ya existe.

**T3 — versión del logger.** `version: '0.1.0'` en los cinco `createLogger` de `src/`; A10 pasa a verde.

**T4 — stop scripts.** Fragmento `spa-server/src/<script>.js` en `stop-dev-server.js` y `stop-preview-server.js`; A9 pasa a verde.

**T5 — metadata, LICENSE, README y CHANGELOG.** `version` `0.1.0`, sin `private`, `author`, `keywords`, `repository.directory`, `files: ["src", "types", "README.md", "LICENSE"]`, `publishConfig.access`; `LICENSE` ISC 2026; `README.md` con exports, CLI, entorno y consumidor; `CHANGELOG.md` con la entrada `0.1.0`.

**T6 — pack y auditoría.** `pnpm --filter @antonydevtech/spa-server pack --pack-destination /tmp`, `tar -tzf` contra los trece archivos esperados, verificación de que el `package.json` del tarball reescribe `catalog:` y `workspace:*`, `publish --dry-run --access public` e instalación del `.tgz` en un `mktemp -d` fuera del repo (import de `site-base.js`/`engine-shell.js`, `preview-server.js` sirviendo un `dist/` y `stop-preview-server.js` deteniéndolo). Borrar el `.tgz`.

**T7 — docs, verificación y cierre.** Actualizar `references/arquitectura/01-publicacion-npm-y-starter.md`, `AGENTS.md`, `README.md` y `specs/02-spa-server.md`; correr `pnpm test` y el build de los dos motores; revisar que el demo conserve su import map y sus scripts; marcar la spec en `Implementada` y cerrar el ODD con la evidencia.

**T8 — correcciones de la review nativa.** Matcher de los stop scripts por ruta exacta resuelta contra `projectRoot` (`packages/spa-server/src/<script>.js` o `node_modules/@antonydevtech/spa-server/src/<script>.js`) con caso negativo señuelo (`R1-unanchored-stop-matcher`, `R3-stop-match-scope`); casos A9 con skip fuera de Linux/POSIX y esperas acotadas; test de puertos ocupados con sonda del siguiente puerto; advisory de docs (`Publicación` de `specs/02`, `scripts.test` de la spec, entorno de A6 en plan/ODD, orden de publicación).

## Verificación

```bash
pnpm --filter @antonydevtech/spa-server test
pnpm test
pnpm --filter @antonydevtech/spa-server pack --pack-destination /tmp
tar -tzf /tmp/antonydevtech-spa-server-0.1.0.tgz
pnpm --filter @antonydevtech/spa-server publish --dry-run --access public
SPA_ENGINE=jquery pnpm build && SPA_ENGINE=vanilla pnpm build
```

Más la instalación del `.tgz` en un `mktemp -d` fuera del repo.

## Riesgos

- **Item 5**: versión nueva en npm con tres dependencias de runtime de terceros y una del workspace. Se cubre con dry-run, auditoría del tarball e instalación fuera del repo; el publish queda para el dueño.
- La suite toca procesos y puertos reales: A6 usa `ss`/`ps` reales (skip fuera de Linux o si faltan las herramientas) y A9 usa `ss`/`ps` falsos en un `PATH` temporal (skip fuera de Linux); procesos hijo reales con deadline, puertos efímeros y limpieza en `after`.
- El fragmento de los stop scripts lo usan `pnpm stop:dev` y `pnpm stop:preview` del demo: A9 afirma que la ruta del monorepo sigue funcionando.

## Evidencia de cierre

- `pnpm --filter @antonydevtech/spa-server test`: **58/58** (A1–A10; 4 previos de `project-api.js` + 54 nuevos; A1–A8 verdes sobre el código original, A9 y A10 rojos hasta T4/T3, los señuelos de A9 rojos hasta T8, y en `bddb6d7` los 6 casos finales de argv: `--eval=`, propio tras `--require`, relativas, `./relativa` y `--env-file`). Primeras corridas de T2: 47 tests, 44 pass, 3 fail; tras T8: 52/52.
- `pnpm test` (raíz): **138/138** en siete filtros (11 API + 58 spa-server + 5 spa-build + 20 dev-logger + 12 jquery-spa-core + 25 vanilla-spa-core + 7 spa-loading-effect).
- `pnpm typecheck`: 1296 errores (baseline), 0 en `packages/spa-server/test` y 0 en `stop-server-helpers.js`; los 43 de `packages/spa-server/src` son previos.
- Tarball (`pack --pack-destination /tmp`): 13 archivos (`package.json`, `README.md`, `LICENSE`, 9 `src/*.js`, `types/spa-server-package.d.ts`); `dev-logger` reescrito a `0.1.1`, `browser-sync` `^3.0.3`, `dotenv` `^16.4.7`, `express` `^5.1.0`; sin `catalog:` ni `workspace:*`.
- `publish --dry-run --access public --no-git-checks`: exit 0 (`Skip publishing @antonydevtech/spa-server@0.1.0 (dry run)`).
- Instalación del `.tgz` en un `mktemp -d` fuera del repo: 205 paquetes, `dev-logger@0.1.1`, imports de `site-base.js` y `engine-shell.js` OK, `preview-server.js` instalado sirviendo `dist/` (200 en `/` y en ruta desconocida) y `stop-preview-server.js` instalado deteniéndolo (exit 0).
- `SPA_ENGINE=jquery pnpm build` y `SPA_ENGINE=vanilla pnpm build`: exit 0; `dist/app/framework/` con el motor elegido, `spa-loading-effect` y `dev-logger`; el demo conserva su import map y sus scripts.
- `git diff --check`: limpio. `grep console.` en `src/`: sin coincidencias.
- Verificación independiente (`gentle-ai-verify`): T5 S4 cumplido y S5 con tres hallazgos del README (aplicados); T6 S6 cumplido con el tarball, las dependencias reescritas, el dry-run y la instalación reproducidos; T8 primera pasada no cumplida (bypass con la ruta propia como argumento entre comillas y regresión cuando `projectRoot` tiene espacios), ambos corregidos y con tests de regresión; recheck final de la guarda por argv con procesos y `ss`/`ps` reales: 9 propios detenidos (exit 0), 8 ajenos intactos (exit 1).
- Review nativa: `review-b2af663d5caba6e1` (tier medium, risk/readability/reliability) escalada por `R1-unanchored-stop-matcher` y `R3-stop-match-scope` (matcher por subcadena); `review-bdf49f9e43fb88c3` con dos CRITICAL corroborados por refuter (`R1-unquoted-argument-stop-bypass`, `R3-plain-argument-stop-ownership`) y validador dirigido que rechazó la corrección previa; `review-e32468fe3f31ac8e` sobre `185ca7f..bddb6d7` **aprobada** (acknowledgement quemado) con advisory no bloqueantes `R2-001`/`R3-node-option-values` (opciones Node con valor como `--cpu-prof-dir`), `R2-002` (esta nota con el matcher viejo) y `R2-003` (totales intermedios 52/132 vs 58/138). El matcher final lee el argv exacto de `/proc/<pid>/cmdline`, salta las opciones de Node según su aridad (rechazando `-e`/`--eval`/`--print`, incluidas formas pegadas, y los argumentos de datos) y resuelve el script ejecutado contra `projectRoot` por ruta exacta; `cwd === projectRoot` no cambia.
- `Risk: item 5` (publicación npm y dependencias de runtime). Cerrado: `@antonydevtech/spa-server@0.1.0` publicado en npm (`latest`), tag anotado `spa-server@0.1.0` sobre `8fb2d30` pusheado y GitHub Release publicado (`spa-server 0.1.0`, Latest) el 2026-12-20; PR #39 mergeada en `8fb2d30`.
