# SPEC 21 — Caracterización, logging y publicación de `@antonydevtech/spa-loading-effect@0.1.0`

> **Estado:** Implementada
> **Depende de:** SPEC 05 (`specs/05-spa-loading-effect.md`); patrón espejo de la SPEC 18 (`specs/18-caracterizacion-jquery-spa-core.md`) y la SPEC 20 (`specs/20-publicacion-vanilla-spa-core.md`)
> **Referencia:** `references/plan/21-publicacion-spa-loading-effect.md`
> **Fecha:** 2026-12-20
> **Objetivo:** Congelar con tests el comportamiento observable de `effect-loading-page.js`, migrar su logging a `@antonydevtech/dev-logger` y publicar `@antonydevtech/spa-loading-effect@0.1.0`.

## Por qué existe

`spa-loading-effect` es el tercer paquete del monorepo que se publica, y el único de los tres que todavía está en `0.0.0`, `"private": true`, sin tests, sin README y con siete `console.*` crudos. La SPEC 15 los dejó fuera de su alcance a propósito y la SPEC 16 los anotó como seguimiento.

Publicar sin tests repite el error que la SPEC 18 vino a evitar: el efecto corre en el arranque de los dos motores (`src/engines/jquery/main.js` y `src/engines/vanilla/main.js`), así que una regresión ahí rompe el primer pintado de cualquier sitio que consuma el paquete.

## Alcance

**Entra:**

- Suite de caracterización de `packages/spa-loading-effect/` con `node --test` y `jsdom`.
- Migración de los siete `console.*` a `@antonydevtech/dev-logger` y alta de la dependencia.
- Metadata de publicación: `0.1.0`, sin `private`, `files`, `publishConfig`, `repository.directory`, `author`, `keywords`.
- `LICENSE` (ISC 2026) y `README.md` del paquete.
- `pnpm test` de la raíz con el filtro nuevo.
- Actualización de `references/plan/publicar-spa-loading-effect-en-npm.md` al estado real.

**No entra:** `spa-server`, `spa-build`, `api/`, `src/`, el HTML/SCSS del demo, `spa.config.js`, el import map de `index.html` ni los vendors.

## Contrato

### Versión y generación

Paquete **`0.1.0`**. Este paquete no tiene generación `vN`: el efecto es uno solo y su único export es `effectLoadingPage()`.

### Estructura del paquete

```text
packages/spa-loading-effect/
  package.json
  LICENSE
  README.md
  src/
    effect-loading-page.js
  test/
    helpers/dom.js
    effect-loading-page.test.js
  types/
    spa-loading-effect.d.js
    spa-loading-effect-package.d.ts
    spa-route-loaded-options.d.js
```

### Infraestructura de test

- `node --test 'test/*.test.js'`, igual que `vanilla-spa-core`.
- `jsdom` `^31.2.0` como `devDependency` (no viaja en el tarball).
- `test/helpers/dom.js`: monta un `JSDOM` y publica en `globalThis` los globals que usa el efecto (`window`, `document`, `Event`, `requestAnimationFrame`); `cleanupDom()` los restaura al final de cada test.
- Los tiempos se controlan con `t.mock.timers` (`setTimeout`) para no esperar los 6 s reales del fallback.
- La consola se captura reemplazando `console.log/warn/error` en el objeto `console` global: el logger resuelve el método en cada emisión, así que el espía alcanza aunque el logger se cree al importar el módulo.

### Qué se afirma (A1–A7)

- **A1** — Con `#loader` y `#layout` presentes y `window.__spaFirstRouteLoaded === true`, el efecto espera 100 ms, aplica `fade-in` al layout en el siguiente `requestAnimationFrame`, aplica `fade-out` al loader y lo quita del DOM cuando llega `transitionend`.
- **A2** — Sin la marca, el efecto no funde nada hasta que `document` recibe `spa:first-route-loaded`; recién entonces aplica los fundidos.
- **A3** — Ante `spa:route-load-error`, el loader no queda bloqueado: el efecto se funde igual y registra el error con el evento recibido.
- **A4** — Si falta `#loader` o falta `#layout`, el efecto no toca el DOM, no lanza y registra el error.
- **A5** — Sin marca y sin evento, a los 6000 ms el efecto se resuelve por fallback, avisa con un `warn` que incluye el tiempo y funde el loader igual.
- **A6** — Si la ejecución del efecto rechaza (por ejemplo `document.querySelector` lanza), el rechazo se registra con `error` y no queda una promesa rechazada sin manejar.
- **A7** — Cada salida pasa por el logger con scope `spa-loading-effect/effect-loading-page` y versión `0.1.0`, con el nivel que corresponde: un `banner` de arranque, `warn` para el fallback por tiempo y `error` para los tres fallos. No queda ningún `console.*` directo en `src/`.

### Logging

`createLogger({ scope: 'spa-loading-effect/effect-loading-page', version: '0.1.0' })` a nivel de módulo, como en `vanilla-spa-core` y `spa-server`. Las siete llamadas actuales quedan en seis:

| Antes | Después |
|---|---|
| `console.log('\n')` (×2, separadores) | se eliminan |
| `console.warn('-----  effect-loading-page.js  -----')` | `log.banner('cargado')` |
| `console.error('Error en carga inicial de ruta SPA:', event)` | `log.error(...)`, mismo texto y argumento |
| `console.warn('Timeout esperando primera ruta SPA (...ms)...')` | `log.warn(...)`, mismo texto |
| `console.error('Loader o layout no encontrado en el DOM')` | `log.error(...)`, mismo texto |
| `console.error('Error en runLoadingEffect:', error)` | `log.error(...)`, mismo texto y argumento |

### Metadata y tarball

`package.json`: `version` `0.1.0`, sin `private`, `author`, `keywords`, `license` ISC, `type` module, `repository` con `directory: "packages/spa-loading-effect"`, `exports` sin cambios (`.`, `./package.json`, `./effect-loading-page.js`), `files: ["src", "types", "README.md", "LICENSE"]`, `publishConfig.access: "public"`, `scripts.test`, `engines.node` se queda en `>=24.0.0`, `dependencies: { "@antonydevtech/dev-logger": "workspace:*" }` (pnpm lo reescribe a la versión publicada en el tarball), `devDependencies: { "jsdom": "^31.2.0" }`.

Tarball esperado bajo `package/`: `package.json`, `README.md`, `LICENSE`, `src/effect-loading-page.js`, `types/spa-loading-effect.d.js`, `types/spa-loading-effect-package.d.ts`, `types/spa-route-loaded-options.d.js`. Nada de `test/`, `node_modules` ni `.tgz`.

`LICENSE` ISC 2026 byte-idéntico al de `vanilla-spa-core` y `jquery-spa-core`.

## Plan de implementación

`references/plan/21-publicacion-spa-loading-effect.md`: T1 rama y documentos; T2 suite de caracterización; T3 migración a dev-logger; T4 metadata, LICENSE y README; T5 pack, auditoría e instalación fuera del repo; T6 docs, verificación y cierre.

## Criterios de aceptación

- [x] `pnpm --filter @antonydevtech/spa-loading-effect test` en verde con A1–A7.
- [x] `pnpm test` de la raíz incluye el filtro nuevo y queda en verde.
- [x] `src/effect-loading-page.js` sin `console.*` y con el logger de `dev-logger`.
- [x] `pnpm --filter @antonydevtech/spa-loading-effect pack` produce el tarball con exactamente los siete archivos listados.
- [x] `publish --dry-run --access public` imprime `0.1.0`, acceso `public` y los mismos archivos.
- [x] Instalación del `.tgz` en una carpeta fuera del repo: `import` del paquete resuelve y el efecto corre con el logger de `dev-logger` instalado como dependencia.
- [x] `pnpm build` de los dos motores sigue copiando `app/framework/spa-loading-effect/` y el demo no cambia su import map.
- [x] El plan viejo de publicación queda actualizado y la spec en `Implementada`.

## Verificación

```bash
pnpm --filter @antonydevtech/spa-loading-effect test
pnpm test
pnpm --filter @antonydevtech/spa-loading-effect pack
tar -tzf packages/spa-loading-effect/antonydevtech-spa-loading-effect-0.1.0.tgz
pnpm --filter @antonydevtech/spa-loading-effect publish --dry-run --access public
SPA_ENGINE=jquery pnpm build && SPA_ENGINE=vanilla pnpm build
```

Más la instalación del `.tgz` en un `mktemp -d` fuera del repo.

## Decisiones

- **D1** — Los siete `console.*` se migran a `dev-logger` dentro de esta spec (elección del dueño), no en una spec aparte. El plan de publicación de 2026-11-29 decía "dependencias: ninguna"; esa línea queda superada.
- **D2** — `scope: 'spa-loading-effect/effect-loading-page'` y `version: '0.1.0'` (la versión del paquete, como `spa-server` usa la suya). El paquete no tiene generación `vN` que usar en su lugar.
- **D3** — `engines.node >=24.0.0` se queda, como pide el plan de publicación: el script `test` corre en Node aunque el efecto viva en el navegador.
- **D4** — `jsdom` entra como `devDependency` del paquete, igual que en `vanilla-spa-core` y `jquery-spa-core`; `files` lo deja fuera del tarball.
- **D5** — El demo no cambia: `spa.config.js`, la copia de Gulp, el import map y el HTML/SCSS del loader quedan como están.

## Riesgos

- **Item 5** (delivery/environment): se publica una versión nueva en npm y el paquete suma una dependencia de runtime (`dev-logger`). Mitigación: dry-run, auditoría del tarball e instalación fuera del repo antes del publish; el publish lo ejecuta el dueño.
- El efecto corre en el arranque de los dos motores. Mitigación: la suite (A1–A7) y el build de los dos motores; la firma `effectLoadingPage()` y el export no cambian.

## Qué **no** entra en esta spec

- `spa-server`, `spa-build`, `api/`, `src/`, el HTML/SCSS del demo.
- Parametrizar el `timeoutMs` de 6000 ms o los selectores `#loader` / `#layout` (siguen fijos).
- Tipos de consumidor (`"types"` en `package.json`): la primera publicación entrega el JS, como las otras dos.
- El publish real: lo corre el dueño con su passkey.

## Resultado

Implementada el 2026-12-20 en `feat/spa-loading-effect-publicacion-npm`: suite A1–A7 (7/7), `pnpm test` de la raíz 84/84 en siete filtros, `src/` sin `console.*`, tarball con los siete archivos y `dev-logger` reescrito a `0.1.1`, dry-run OK e instalación del `.tgz` fuera del repo con el efecto corriendo. `pnpm build` con los dos motores copia el loader sin cambios. El publish real queda para el dueño.

Nota: los banners de `types/spa-loading-effect.d.js` y `types/spa-loading-effect-package.d.ts` tenían las tres líneas de distinta longitud; se normalizaron a la convención de banners. Sin cambios de tipos.
