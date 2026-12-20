# Plan — Caracterización y publicación de `@antonydevtech/spa-server@0.1.0`

> Estado: en curso (T1 cerrada, 2026-12-20)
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

**T2 — suite de caracterización.** `test/site-base.test.js` (A1, A2) con import por URL con query para tener instancia nueva y `document` simulado; `test/engine-shell.test.js` (A3); `test/find-available-port.test.js` (A4); `test/stop-server-helpers.test.js` (A6, Linux) con `ss`/`ps` falsos; `test/cli.test.js` (A7–A9, A10) con subprocesos, proyecto temporal y puertos efímeros. Se conserva `test/project-api.test.js` (A5). El script `test` del paquete pasa de `node --test` a `node --test 'test/*.test.js'` (igual que `vanilla-spa-core` y `spa-loading-effect`) para que el runner no ejecute `test/helpers/` como tests; el filtro de la raíz ya existe.

**T3 — versión del logger.** `version: '0.1.0'` en los cinco `createLogger` de `src/`; A10 pasa a verde.

**T4 — stop scripts.** Fragmento `spa-server/src/<script>.js` en `stop-dev-server.js` y `stop-preview-server.js`; A9 pasa a verde.

**T5 — metadata, LICENSE, README y CHANGELOG.** `version` `0.1.0`, sin `private`, `author`, `keywords`, `repository.directory`, `files: ["src", "types", "README.md", "LICENSE"]`, `publishConfig.access`; `LICENSE` ISC 2026; `README.md` con exports, CLI, entorno y consumidor; `CHANGELOG.md` con la entrada `0.1.0`.

**T6 — pack y auditoría.** `pnpm --filter @antonydevtech/spa-server pack --pack-destination /tmp`, `tar -tzf` contra los trece archivos esperados, verificación de que el `package.json` del tarball reescribe `catalog:` y `workspace:*`, `publish --dry-run --access public` e instalación del `.tgz` en un `mktemp -d` fuera del repo (import de `site-base.js`/`engine-shell.js`, `preview-server.js` sirviendo un `dist/` y `stop-preview-server.js` deteniéndolo). Borrar el `.tgz`.

**T7 — docs, verificación y cierre.** Actualizar `references/arquitectura/01-publicacion-npm-y-starter.md`, `AGENTS.md`, `README.md` y `specs/02-spa-server.md`; correr `pnpm test` y el build de los dos motores; revisar que el demo conserve su import map y sus scripts; marcar la spec en `Implementada` y cerrar el ODD con la evidencia.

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
- La suite toca procesos y puertos reales: se cubre con `ss`/`ps` falsos en un `PATH` temporal, proceso hijo real, puertos efímeros y salteo fuera de Linux.
- El fragmento de los stop scripts lo usan `pnpm stop:dev` y `pnpm stop:preview` del demo: A9 afirma que la ruta del monorepo sigue funcionando.

## Evidencia de cierre

Pendiente (T1 cerrada: rama, spec, plan y ODD creados el 2026-12-20; sin commit, el dueño revisa).
