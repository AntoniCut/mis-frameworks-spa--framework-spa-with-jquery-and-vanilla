# SPEC 22 — Caracterización y publicación de `@antonydevtech/spa-server@0.1.0`

> **Estado:** Implementada
> **Depende de:** SPEC 02 (`specs/02-spa-server.md`), SPEC 15 (`specs/15-dev-logger-integracion-vanilla-server-src.md`); patrón espejo de la SPEC 21 (`specs/21-publicacion-spa-loading-effect.md`)
> **Referencia:** `references/plan/22-publicacion-spa-server.md`
> **Fecha:** 2026-12-20
> **Objetivo:** Congelar con tests el comportamiento observable de `@antonydevtech/spa-server`, cerrar sus huecos de publicación (versión del logger, parada de procesos instalados, metadata, licencia y docs) y publicar `@antonydevtech/spa-server@0.1.0`.

## Por qué existe

`spa-server` es el quinto paquete del monorepo que se publica, después de `dev-logger`, `jquery-spa-core`, `vanilla-spa-core` y `spa-loading-effect`. Es distinto de los cuatro: no es una librería de navegador sino el runtime local del proyecto —cuatro scripts de consola (`dev-server.js`, `preview-server.js`, `stop-dev-server.js`, `stop-preview-server.js`) y tres módulos que consumen `spa-build` y `src/`. Hoy está en `0.0.0`, `"private": true`, sin `README`, `LICENSE` ni `CHANGELOG`, sin `files` ni `publishConfig`, y solo `project-api.js` tiene tests (4 casos, `test/project-api.test.js`): los otros ocho archivos de `src/` no tienen ninguno.

Tiene además dos huecos propios de publicación:

- Los cinco `createLogger(...)` de `src/` están fijados a `version: '0.0.0'` desde la SPEC 15, que es anterior a que el paquete tuviera versión publicable.
- `stop-dev-server.js` y `stop-preview-server.js` reconocen su propio proceso por el fragmento `packages/spa-server/src/<script>.js`, que solo existe dentro de este monorepo: instalado desde npm la ruta es `node_modules/@antonydevtech/spa-server/src/<script>.js` y el stop no encuentra el proceso. `references/arquitectura/01-publicacion-npm-y-starter.md` ya lo lista como bloqueante de publicación.

Publicar sin caracterizar repite el error que la SPEC 18 vino a evitar: `site-base.js` y `engine-shell.js` los consumen `spa-build` y `src/config/site-base.js`, y los scripts de la raíz son el `pnpm dev` y el `pnpm preview` del demo.

## Alcance

**Entra:**

- Suite de caracterización de `packages/spa-server/` con `node --test`, sin dependencia nueva.
- Subida de la versión del logger a `0.1.0` en los cinco archivos que lo crean.
- Arreglo de los stop scripts para reconocer el proceso propio también cuando se lanzó desde la ruta instalada.
- Metadata de publicación: `0.1.0`, sin `private`, `files`, `publishConfig`, `repository.directory`, `author`, `keywords`.
- `LICENSE` (ISC 2026), `README.md` y `CHANGELOG.md` del paquete.
- Actualización de `references/arquitectura/01-publicacion-npm-y-starter.md` y de las listas de paquetes publicables.

**No entra:** `spa-build`, `api/`, `src/`, el HTML/SCSS del demo, `spa.config.js`, el import map de `index.html`, los vendors, ni migrar los consumidores del repo a la ruta instalada (siguen con `workspace:*` y las rutas locales de los scripts de la raíz).

## Contrato

### Versión y generación

Paquete **`0.1.0`**. No tiene generación `vN`: es el runtime local del proyecto, sin variantes por motor.

### Estructura del paquete

```text
packages/spa-server/
  package.json
  LICENSE
  README.md
  CHANGELOG.md
  src/
    dev-server.js
    engine-shell.js
    find-available-port.js
    preview-server.js
    project-api.js
    site-base.js
    stop-dev-server.js
    stop-preview-server.js
    stop-server-helpers.js
  test/
    project-api.test.js
    site-base.test.js
    engine-shell.test.js
    find-available-port.test.js
    stop-server-helpers.test.js
    cli.test.js
    helpers/fake-process-bin.js
  types/
    spa-server-package.d.ts
```

### Infraestructura de test

- `node --test 'test/*.test.js'`: el script `test` del paquete pasa del `node --test` pelado al glob, igual que `vanilla-spa-core` y `spa-loading-effect`; sin el glob el runner también ejecuta `test/helpers/` como si fueran tests.
- **Sin `devDependency` nueva**: la rama navegador de `site-base.js` solo lee `document.baseURI` y se cubre con un `document` simulado (`globalThis.document = { baseURI }`), no hace falta `jsdom`.
- `site-base.js` evalúa `SITE_BASE` al importarse: cada caso se importa con una URL distinta (`new URL('../src/site-base.js?caso=N', import.meta.url)`) para obtener una instancia nueva, y el `globalThis.document` simulado se borra en `after` de cada caso.
- Los helpers de stop (`A6`) usan las herramientas reales `ss`, `ps` y `/proc` de Linux y se saltean fuera de Linux o si faltan `ss`/`ps`; los casos CLI de stop (`A9`) usan un `PATH` falso con ejecutables sh y también se saltean fuera de Linux/POSIX.
- Los casos CLI de stop (`A9`) usan un `PATH` falso (un `ss` y un `ps` de mentira, ejecutables sh, en un directorio temporal), un proceso hijo real de Node y puertos efímeros; cada proceso hijo se registra y se mata en `after`, y las esperas tienen deadline. Nada de BrowserSync ni de abrir navegador en la suite.

### Qué se afirma (A1–A10)

- **A1** — `src/site-base.js` en Node: `SITE_BASE` válida (`/framework-spa-with-jquery-and-vanilla`) da `base` igual a ese valor; vacía o `/` da `''`; los espacios alrededor se recortan; ausente lanza `Falta la variable de entorno SITE_BASE. Defínela en .env (ver .env.example). Para la raíz del dominio use SITE_BASE= vacío.`; inválida (`framework`, `/a/`, `/a//b`, `/a b`) lanza `SITE_BASE no es válida: "<valor>". Debe ser vacía (raíz), o empezar por "/" sin "/" final y sin "//".`.
- **A2** — `src/site-base.js` en navegador: con `document` definido, `base` sale de `document.baseURI` sin el `/` final (`http://localhost/framework-spa-with-jquery-and-vanilla/` → `/framework-spa-with-jquery-and-vanilla`; `http://localhost/` → `''`) y no lee `SITE_BASE`.
- **A3** — `src/engine-shell.js`: `normalizeEngine` devuelve `'jquery'` con `undefined`/`null`, acepta `'jquery'` y `'vanilla'` y lanza `engine inválido: "<valor>". Usa "jquery" o "vanilla" en SPA_ENGINE o en spa.config.js.` con cualquier otro valor (incluidos `''` y no strings); `resolveConfiguredEngine` deja ganar `SPA_ENGINE` no vacío sobre la config y cae a la config cuando falta o está vacío; `resolveEngineShell` deja el contenido del bloque `@engine:<elegido>:start/end` sin marcadores, borra el bloque del otro motor y no falla si el bloque falta.
- **A4** — `src/find-available-port.js`: `DEFAULT_MAX_PORT_ATTEMPTS` es 20; `getPortRange(9876)` devuelve 20 puertos consecutivos y `getPortRange(65530)` corta en 65535 (`maxAttempts <= 0` da `[]`); `findAvailablePort` con el puerto de partida ocupado por un `net.Server` devuelve el siguiente libre; un puerto inválido lanza `DEV_SERVER_PORT no es un puerto válido (abc). Usa un entero entre 1 y 65535.` (con el `envName` recibido); sin ningún puerto libre en el rango lanza `No hay ningún puerto libre entre <primero> y <último>. Libera alguno o cambia <envName>.`.
- **A5** — `src/project-api.js`: se conservan los 4 tests actuales de `test/project-api.test.js` (`null` sin `api/src/app.js`, fábrica con `createApp`, error de contrato sin `createApp`, error con contexto ante import roto).
- **A6** — `src/stop-server-helpers.js` (Linux): `getProcessIdsListeningOnPorts` devuelve el pid de este proceso cuando escucha en un puerto local y `[]` en un puerto libre; `getProcessCommand(process.pid)` contiene la línea de comandos del proceso; `getProcessCwd(process.pid)` es `process.cwd()`; `waitForProcessIdsToLeavePorts` resuelve cuando el puerto se libera; `stopServerInstance` sin pids registra el aviso y vuelve sin llamar a `process.exit`.
- **A7** — `src/preview-server.js` como subproceso sobre un proyecto temporal con `dist/index.html`: sirve ese HTML en `/`, responde el mismo `index.html` en una ruta desconocida (fallback SPA) y, sin `dist/`, sale con código 1 y registra el error. No se usa `--open`.
- **A8** — `src/dev-server.js` como subproceso: con `DEV_SERVER_PORT=abc` (que `Number()` convierte a `NaN`) sale con código 1 y `DEV_SERVER_PORT no es un puerto válido (NaN). Usa un entero entre 1 y 65535.` en la salida, con el prefijo `[spa-server/dev-server]`. El arranque completo con BrowserSync no se levanta en la suite.
- **A9** — `src/stop-dev-server.js` y `src/stop-preview-server.js` como subproceso con el `PATH` falso (Linux): sin ningún proceso en el rango salen con código 0; con un proceso hijo real cuyo comando ejecuta `node <tmp>/node_modules/@antonydevtech/spa-server/src/<script>.js` o `node <tmp>/packages/spa-server/src/<script>.js` y `cwd` igual al del stop, lo reconocen, lo terminan y salen con código 0. Con un proceso ajeno señuelo (`<tmp>/otro-spa-server/src/<script>.js` o `<tmp>/node_modules/@antroscope/spa-server/src/<script>.js`, mismo `cwd` y mismo puerto) salen con código 1, listan el proceso ajeno y **no lo matan**; tampoco matan a un proceso ajeno con la ruta propia pasada como argumento literal entre comillas, y sí reconocen el proyecto cuando su ruta tiene espacios. **Rojo antes del arreglo de S3; los señuelos, rojo antes de T8.**
- **A10** — Los cinco `createLogger` usan `version: '0.1.0'`, igual que la versión del paquete, con el scope `spa-server/<archivo>` que ya tienen (`dev-server`, `preview-server`, `stop-dev-server`, `stop-preview-server`, `stop-server-helpers`). `src/` sigue sin `console.*`. **Rojo antes de S2.**

### Logging

Los cinco archivos con logger cambian solo la versión:

| Archivo | Scope | Versión antes | Versión después |
|---|---|---|---|
| `src/dev-server.js` | `spa-server/dev-server` | `0.0.0` | `0.1.0` |
| `src/preview-server.js` | `spa-server/preview-server` | `0.0.0` | `0.1.0` |
| `src/stop-dev-server.js` | `spa-server/stop-dev-server` | `0.0.0` | `0.1.0` |
| `src/stop-preview-server.js` | `spa-server/stop-preview-server` | `0.0.0` | `0.1.0` |
| `src/stop-server-helpers.js` | `spa-server/stop-server-helpers` | `0.0.0` | `0.1.0` |

### Stop scripts

`stop-dev-server.js` y `stop-preview-server.js` pasan a `stopServerInstance` (`serverScripts: string[]`) las dos rutas relativas aceptadas del script: `packages/spa-server/src/<script>.js` y `node_modules/@antonydevtech/spa-server/src/<script>.js`. La identidad del proceso se decide por **ruta exacta** leyendo el argv exacto del proceso en `/proc/<pid>/cmdline`: el script ejecutado —el primer argumento tras el ejecutable y sus opciones, saltando el valor de las opciones de Node que consumen uno— tiene que coincidir, por ruta resuelta exacta contra `projectRoot`, con una de las rutas aceptadas (la absoluta, la relativa al proyecto o la relativa con `./`); cualquier `-e`/`--eval`/`-p`/`--print` ejecuta código en línea y nunca cuenta como el script del proyecto, y no se buscan subcadenas ni valen argumentos de datos. La regla de `cwd === projectRoot` no cambia. Así un proceso señuelo (`otro-spa-server/…`, `@otroscope/spa-server/…`, otra raíz `packages/…`) o con la ruta propia como argumento literal entre comillas no se mata, y una raíz de proyecto con espacios sí se reconoce (T8, corrección de la review nativa).

### Metadata y tarball

`package.json`: `version` `0.1.0`, sin `private`, `author`, `keywords`, `license` ISC, `type` module, `repository` con `directory: "packages/spa-server"`, `exports` sin cambios (las siete entradas actuales, sin `"."`), `files: ["src", "types", "README.md", "LICENSE"]`, `publishConfig.access: "public"`, `scripts.test: "node --test 'test/*.test.js'"`, `engines.node` se queda en `>=24.0.0`, `dependencies: { "@antonydevtech/dev-logger": "workspace:*", "browser-sync": "catalog:", "dotenv": "catalog:", "express": "catalog:" }` (pnpm los reescribe a versión en el tarball) y sin `devDependencies`.

Tarball esperado bajo `package/` (13 archivos): `package.json`, `README.md`, `LICENSE`, los nueve `src/*.js` y `types/spa-server-package.d.ts`. Nada de `test/`, `node_modules`, `CHANGELOG.md` ni `.tgz`.

`LICENSE` ISC 2026 byte-idéntica a la de `vanilla-spa-core` y `spa-loading-effect`.

`README.md` del paquete: qué exporta (`./site-base.js` → `base`; `./engine-shell.js` → `normalizeEngine`, `resolveConfiguredEngine`, `resolveEngineShell`), las cuatro entradas CLI y cómo se lanzan (`node …`), las variables de entorno que leen (`SITE_BASE`, `DEV_SERVER_PORT`, `PREVIEW_SERVER_PORT`, `SPA_ENGINE`), qué espera del proyecto consumidor (`index.html`, `app/` o `dist/`, `api/src/app.js` opcional, `spa.config.js` para el motor), las dependencias de runtime y que `types/` es para el `checkJs` de este repo (sin campo `"types"`).

`CHANGELOG.md` con la entrada `0.1.0` del 2026-12-20, con el formato de `packages/spa-loading-effect/CHANGELOG.md`.

## Plan de implementación

`references/plan/22-publicacion-spa-server.md`: T1 rama y documentos; T2 suite de caracterización (A1–A8 verdes, A9 y A10 rojos); T3 versión del logger; T4 stop scripts; T5 metadata, LICENSE, README y CHANGELOG; T6 pack, auditoría e instalación fuera del repo; T7 docs, verificación y cierre.

## Criterios de aceptación

- [x] `pnpm --filter @antonydevtech/spa-server test` en verde con A1–A10.
- [x] `pnpm test` de la raíz en verde con el filtro de `spa-server` ampliado.
- [x] Los cinco `createLogger` con `version: '0.1.0'` y `src/` sin `console.*`.
- [x] `pnpm --filter @antonydevtech/spa-server pack` produce el tarball con exactamente los trece archivos listados.
- [x] `publish --dry-run --access public` imprime `0.1.0`, acceso `public`, los mismos archivos y las dependencias reescritas (sin `catalog:` ni `workspace:*`).
- [x] Instalación del `.tgz` en una carpeta fuera del repo: `import` de `site-base.js` y `engine-shell.js` resuelve, el `preview-server.js` instalado sirve un `dist/` y su `stop-preview-server.js` lo detiene.
- [x] `pnpm build` de los dos motores sigue copiando y resolviendo lo mismo, y el demo no cambia `spa.config.js`, el import map ni sus scripts.
- [x] `references/arquitectura/01-publicacion-npm-y-starter.md`, `AGENTS.md`, `README.md` y `specs/02-spa-server.md` actualizados; la spec en `Implementada`.
- [x] Publicación real en npm de `@antonydevtech/spa-server@0.1.0` (`latest`), tag anotado `spa-server@0.1.0` sobre `8fb2d30` y GitHub Release publicado.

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

## Decisiones

- **D1** — Suite con `node --test` y sin dependencia nueva: la rama navegador de `site-base.js` solo lee `document.baseURI` y se cubre con un `document` simulado en vez de `jsdom`.
- **D2** — El scope `spa-server/<archivo>` se queda y la versión del logger sube a `'0.1.0'`, la versión del paquete, como en `spa-loading-effect`.
- **D3** — Los stop scripts reconocen el proceso instalado sin depender de la ruta del monorepo: la identidad se decide por ruta exacta del script resuelta contra `projectRoot`, aceptando solo `packages/spa-server/src/<script>.js` y `node_modules/@antonydevtech/spa-server/src/<script>.js` (T4 lo intentó con el fragmento común `spa-server/src/<script>.js`; la review nativa demostró que esa subcadena mata procesos señuelo y T8 lo reemplazó por la ruta exacta con un caso negativo). `references/arquitectura/01-publicacion-npm-y-starter.md` ya lo listaba como bloqueante; el resto de los consumidores del repo no se toca.
- **D4** — `CHANGELOG.md` queda en la carpeta del paquete y fuera de `files`, como en los cuatro publicados: lo pide `references/docs/01-como-hacer-una-release.md` antes de taggear.
- **D5** — `exports` sin cambios: no hay export `"."`; los módulos internos (`find-available-port.js`, `project-api.js`, `stop-server-helpers.js`) siguen sin exportarse.
- **D6** — El demo y los consumidores del repo no cambian: siguen con `workspace:*`, las rutas locales de los scripts de la raíz y `spa.config.js` → `packages/spa-server/src/site-base.js`.
- **D7** — Tipos de consumidor (`"types"` en `package.json`) fuera, como en las otras publicaciones.

## Riesgos

- **Item 5** (delivery/environment): se publica una versión nueva en npm con tres dependencias de runtime de terceros (`browser-sync`, `dotenv`, `express`) y una del workspace (`dev-logger`). Mitigación: dry-run, auditoría del tarball con las dependencias reescritas e instalación fuera del repo con arranque y parada reales; el publish lo ejecuta el dueño.
- La suite toca procesos y puertos reales (helpers de stop y subprocesos CLI). Mitigación: A6 usa `ss`/`ps` reales y se saltea fuera de Linux o si faltan; A9 usa `ss`/`ps` falsos en un `PATH` temporal con skip fuera de Linux; procesos hijo reales con deadline y limpieza en `after`, y puertos efímeros.

## Qué **no** entra en esta spec

- `spa-build`, `api/`, `src/`, el HTML/SCSS del demo, `spa.config.js`, el import map y los vendors.
- Migrar los consumidores del repo a la ruta instalada (`import.meta.resolve`, `node_modules/.bin`) ni el starter de `references/arquitectura/01-publicacion-npm-y-starter.md`.
- Soportar Windows o macOS en los stop scripts (`ss`, `ps` y `/proc` siguen siendo Linux).
- Levantar BrowserSync en la suite: el arranque completo de `dev-server.js` se prueba solo en su camino de error de puerto, y el humo real es `pnpm dev` del dueño.
- El publish real y el tag/release: los corre el dueño con su passkey.
- Tipos de consumidor (`"types"` en `package.json`).

## Resultado

Implementada y publicada el 2026-12-20 (rama `feat/spa-server-publicacion-npm`, PR #39 mergeada en `8fb2d30`): suite A1–A10 con **58 tests** (`node --test`, sin dependencia nueva; A1–A8 verdes sobre el código original, A9 y A10 rojos hasta T4 y T3, los señuelos de A9 rojos hasta T8, el bypass entre comillas y la ruta con espacios rojos hasta el ajuste de T8, y los 6 casos finales de argv —`--eval=`, `--require`, relativas, `./relativa` y `--env-file`— en `bddb6d7`), `pnpm test` de la raíz **138/138** en siete filtros (11 API + 58 spa-server + 5 spa-build + 20 dev-logger + 12 jquery-spa-core + 25 vanilla-spa-core + 7 spa-loading-effect), `pnpm typecheck` en el baseline de **1296** con 0 en `packages/spa-server/test` y 0 en `stop-server-helpers.js`. Los cinco `createLogger` en `0.1.0`; `src/` sin `console.*`; los stop scripts leen el argv exacto de `/proc/<pid>/cmdline`, saltan las opciones de Node con aridad (rechazando `-e`/`--eval`/`--print`, incluidas las formas pegadas, y los argumentos de datos), resuelven el script ejecutado contra `projectRoot` por ruta exacta y mantienen `cwd === projectRoot`; detienen la instancia lanzada desde `node_modules/@antonydevtech/spa-server/` y la del monorepo, y no tocan procesos señuelo (D3/T8). Tarball de 13 archivos con las dependencias reescritas (`dev-logger` 0.1.1, `browser-sync` ^3.0.3, `dotenv` ^16.4.7, `express` ^5.1.0), dry-run OK e instalación del `.tgz` fuera del repo con imports, preview y stop reales funcionando. `pnpm build` con los dos motores exit 0 y el demo sin cambios. Verificación independiente (`gentle-ai-verify`): T5 (S4 cumplido; S5 con tres hallazgos del README, aplicados), T6 (S6 cumplido), T8 (primera pasada no cumplida: bypass con la ruta entre comillas y regresión con espacios en `projectRoot`, corregidos) y recheck final de la guarda por argv (9 propios detenidos, 8 ajenos intactos). Review nativa: `review-b2af663d5caba6e1` escaló por dos CRITICAL sobre el matcher por subcadena (`R1-unanchored-stop-matcher`, `R3-stop-match-scope`), `review-bdf49f9e43fb88c3` fue rechazada por el validador dirigido (`R1-unquoted-argument-stop-bypass`, `R3-plain-argument-stop-ownership`) y `review-e32468fe3f31ac8e`, sobre `185ca7f..bddb6d7`, quedó **aprobada** (acknowledgement quemado) con los advisory no bloqueantes `R2-001`/`R3-node-option-values` (tabla de aridad de opciones de Node, `--cpu-prof-dir`), `R2-002` (nota del plan con el matcher viejo) y `R2-003` (totales intermedios); `R2-002` y `R2-003` se corrigieron en este cierre documental y `R2-001`/`R3-node-option-values` quedan como trabajo posterior. Publicación real: `@antonydevtech/spa-server@0.1.0` en npm (`latest`), tag anotado `spa-server@0.1.0` sobre `8fb2d30` pusheado y GitHub Release publicado (`Latest`, sin draft/prerelease).
