# ODD — SPEC 18 Caracterización de `@antonydevtech/jquery-spa-core`

Objetivo, alcance y criterios: `specs/18-caracterizacion-jquery-spa-core.md` (fuente de verdad, no se copia aquí).
Plan: `references/plan/18-caracterizacion-jquery-spa-core.md`.
Rama: `feat/jquery-spa-core-publicacion-npm`. Entrega: el usuario revisa y commitea. Verificación: `pnpm --filter @antonydevtech/jquery-spa-core test`, `pnpm test` y smoke manual con `SPA_ENGINE=jquery`.

## Specs

- S1 — Infraestructura: `node:test` + `jsdom` como `devDependency` del paquete, script `test` propio y el paquete sumado a la cadena de `pnpm test` de la raíz. La dependencia nueva requiere OK explícito del dueño.
- S2 — Arranque: `start()` sin `initSpa` lanza; el default es la rama ESM; `isJQueryModule: false` elige la clásica; en ambas se registra el plugin y se llama `initSpa`.
- S3 — Contrato de ruta: `import(`${routeModulesBase}/${file}.js`)`, el primer export es la ruta, y un módulo roto no se reintenta.
- S4 — Navegación: las tres fases, el descarte por `navigationToken`, `pushState`/`replaceState`/`popstate` y el `components` con URL falsa.
- S5 — Errores: el 404 de vista se pinta como HTML y no rechaza; eventos `spa:route-load-error` y `spa:first-route-loaded`.
- S6 — No regresión: ningún archivo de `src/` se edita para hacer pasar un test; `pnpm test` de la raíz sigue verde.
- S7 — Tipado de la suite: los tests y sus fixtures quedan sin errores de `tsc` ni `any` injustificados, con `typescript` instalado en la raíz para que el editor use el mismo compilador que la terminal. Scope agregado al cerrar T4 (ver L9).

## Tasks

- [x] T1 — S1 — inline — branch, spec, plan y ODD.
- [x] T2 — S1 — inline — `jsdom`, script `test`, cadena de la raíz y test de humo.
- [x] T3 — S2-S3 — inline — fixtures, servidor HTTP y tests de arranque y contrato de ruta.
- [x] T4 — S4-S5 — inline — tests de navegación, 404 y componentes.
- [x] T5 — S6 — inline — suite completa, `pnpm test`, tipado de los tests y cierre (smoke manual diferido a la SPEC 19).
- [x] T6 — S7 — inline — `typescript` en la raíz, script `typecheck`, `jsconfig` y alineación del editor.

## Log

- L1 (2026-12-13, pedido original, verbatim):

```text
    *****  Vamos a trabajar para que este paquete "jquery-spa-core" se pueda subir a NPM  *****

A dia de hoy tal y como esta el plugin y con engine = jquery funciona.

-  Opción A  =>  Dime que hay que hacer para subir el paquete:
    -  El paquete se llamaria jquery-spa-core 0.1.0 ???
    -  El plugin dentro del paquete es v5.
       Clon del proyecto mis plugin SPA de jQuery  al que le hemos añadido el devlogger
       se puede llamar 5.0.0 o 5.0.1 o 0.1.0 como el paquete ???.

-  Opción B  =>  Realizamos las mejoras que has dicho antes y subir el paquete:
    -  El paquete se llamaria jquery-spa-core 0.1.0 ???
    -  El plugin dentro del paquete seria v6.
       se puede llamar 6.0.0 o 0.1.0 como el paquete ???.
```

- L2 (2026-12-13, decisión de versión y generación, verbatim):

```text
Mi propuesta es 0.1.0 y v6 para el plugin, porque antes tenia el plugin
en v1, v2, v3, v4 y v5 para el resto de proyectos sin subir a NPM Ya
con v6 es como si empezara de cero para un desarrollo serio.
```

- L3 (2026-12-13, orden de trabajo delegado, verbatim):

```text
Lo que veas mejor. eso si deja el plan en references.
```

- L4 (2026-12-13, decisiones del agente): orden `18 → 19`, tests primero. `jsdom` entra como `devDependency` del paquete y es la única dependencia nueva; se avisa al dueño porque `AGENTS.md` prohíbe agregar dependencias sin pedido. Los loaders clásicos no se testean en jsdom (inyectan `<script>`): quedan para el smoke manual. Los tests importan el plugin desde `v5/` y la SPEC 19 reapunta ese import al mover a `v6/`.
- L5 (2026-12-13, autorización de la dependencia, verbatim de la opción elegida):

```text
jsdom como devDependency y arranco los tests
```

Con esto el único pendiente de S1 queda cerrado: `jsdom` es `devDependency` de `packages/jquery-spa-core`, no viaja en el tarball y no toca el runtime. Habilita A1–A10 con DOM real.
- L6 (2026-12-13, T2–T3 verificados): `jsdom ^31.2.0` queda como `devDependency` del paquete (nada en el importer de la raíz). Helpers `test/helpers/{dom,http-server,spa}.js`, un test de humo, fixtures (2 vistas, el layout, 3 módulos de ruta) y las suites `start.test.js` (A1–A3) y `route-contract.test.js` (A4–A5). RED observado con solo `*.test.js` y sin helpers (`ERR_MODULE_NOT_FOUND`, 3 fallos), después GREEN `tests 7 / pass 7 / fail 0` (~670 ms, sin red externa, servidor en `127.0.0.1:0`). `pnpm test` de la raíz: **47 tests, 0 fallos** con los cinco filtros verdes (api 11, spa-server 4, spa-build 5, dev-logger 20, jquery-spa-core 7). `packages/jquery-spa-core/src` sin un solo cambio (`git diff --stat` y `git status` vacíos sobre esa ruta).

Desvíos aceptados, con el motivo observado:

1. El script del paquete quedó `node --test --experimental-test-module-mocks 'test/*.test.js'`, no el `node --test` literal del plan. En Node 24.22.3 `mock.module` es `undefined` sin el flag (`TypeError: mock.module is not a function`), así que A3 no se puede afirmar sin él; con el flag es estable (5 corridas verdes). El glob posicional evita además que `node --test` tome `test/helpers/*.js` como tests y que `fixtures/routes/route-broken.js` rompa la suite.
2. A5 no usa un contador de imports: Node evalúa una sola vez un módulo que lanza, así que el contador no distingue el guard `brokenRouteModules` del plugin del cacheo del runtime. A5 afirma el observable real del plugin: el aviso `Módulo de ruta previamente roto, se omite reimport` espiado con `t.mock.method(console, 'warn')`, exigido exactamente una vez en la segunda navegación, más la 404 repintada.
3. A4 queda documentado con precisión: el plugin usa `Object.values(mod)[0]`, que es la primera clave del namespace ESM en orden alfabético, no el orden de declaración. Los fixtures nombran `firstExport`/`secondExport` para que ambas lecturas coincidan.
- L7 (2026-12-13, T4 verificado): `test/navigation.test.js` con A6–A10. `tests 12 / pass 12 / fail 0` (~0,9 s) y `pnpm test` de la raíz **52 tests, 0 fallos**. El helper HTTP ganó `holdNextResponse()` (compuerta determinista, sin timers) para A6 y A7; A7 se observa por el aviso `Navegación descartada (obsoleta)` en `console.log`, porque el plugin no emite evento público para la navegación obsoleta. `src/` sigue sin cambios.

**Hallazgo que importa para la SPEC 19 (A9).** Con `base: ''` un click de navegación **nunca hace `pushState`**: `buildPathname()` arma `'//<path>'` y `new URL('//route-b', origin).pathname` colapsa a `'/'`, igual al pathname actual, así que la URL del navegador no cambia. Con el `SITE_BASE` del demo sí funciona, y por eso el test afirma la regla con `base` no vacía. No se corrige acá (esta spec congela lo que hay), pero **un consumidor del paquete publicado con base vacía va a ver navegación sin URL**. Candidato a arreglo en la SPEC 19 o en una spec propia.
- L8 (2026-12-13, T5 y cierre): tipado de los tests. El repo tiene `checkJs: true`, `strict: true` y `jsconfig.json` incluye `packages/jquery-spa-core`, pero no hay `tsc` instalado, así que el chequeo se corre con `npx -y -p typescript@5 tsc -p jsconfig.json --noEmit`. Baseline: **30 errores** en `packages/jquery-spa-core/test/**`. Corregidos con anotaciones reales y casts angostos comentados, sin `@ts-nocheck`, `@ts-ignore` ni `@ts-expect-error`: campos `headerTitle`/`favicon`/`styles`/`scripts` en los fixtures de ruta, cast del `null` de URL falsa en `route-components.js` (el runtime soporta URL falsa aunque el tipo declare `string|undefined`), vista `Record<string, any>` de `globalThis` en `helpers/dom.js`, hints `Promise<void>` en los helpers, `JQueryStatic` usado como tipo **global** de `@types/jquery` (no como export del módulo) y rest params tipados con `Parameters<...>`. Resultado: el filtro de `test/` no imprime nada y el total del proyecto baja de **1783 a 1753** (exactamente 30), sin sumar errores fuera. Suite 12/12, `pnpm test` 52/52, `git diff` vacío sobre `src/`, `types/` y `jsconfig.json`.

Cierre: el smoke manual en navegador queda **diferido a la SPEC 19** con motivo: esta spec no modificó una sola línea de `src/`, así que no hay comportamiento nuevo que humear; el navegador importa cuando cambian las rutas de assets y jQuery, que es la spec siguiente. Los 1753 errores de tipado restantes son preexistentes (vendors jQuery UI con `define`, `src/`, `api/`) y quedan fuera de alcance; limpiarlos requiere excluir los vendors en `jsconfig.json` o usar el script `pnpm add:ts-nocheck` que ya existe en el repo.
- L9 (2026-12-13, S7 agregada al cerrar): el typo de los tests no se podía verificar porque el repo tenía `checkJs: true` y **ningún TypeScript instalado**. Se agregó `typescript@5.9.3` como `devDependency` de la raíz, el script `pnpm typecheck` (`tsc -p jsconfig.json --noEmit`) con su entrada en `scriptsDoc`, y `.vscode/settings.json` → `typescript.tsdk` para que el editor use el mismo compilador (ese archivo está en `.gitignore`: hay que repetirlo por clon). También se corrigió `exclude` de `jsconfig.json` a `**/node_modules` y `**/dist`.

Descartado a propósito: `typescript@7.0.2`, que pnpm resolvió como `latest`. Su paquete solo expone `bin: tsc` y **no incluye `tsserver`**, así que no puede respaldar el lenguaje del editor. Se instaló la 5.9.3, última 5.x, que sí lo trae.

Portabilidad del tipado, verificada tras dos bugs latentes que el editor destapó: (1) `bridgeWindow`/`bridgeJQuery`/`windowRecord` declaraban `@param {Window}` —el del DOM— pero siempre reciben el `DOMWindow` de jsdom, una asignación que pasa o falla según la versión de `lib.dom`; ahora usan `import('jsdom').JSDOM['window']`. (2) El global `JQueryStatic` de `@types/jquery` vive en un `.d.ts` que llega por `<reference>` y **TypeScript 6 y 7 dejaron de resolverlo**; se reemplazó por un contrato propio, `LabJQuery`, en `test/lab-window.d.ts`. Resultado: `packages/jquery-spa-core/test` compila **limpio en 5.3.0-dev.20230808, 5.9.3, 6.0.3 y 7.0.2**, con 3 `any` justificados (los dos `start()` inválidos de A1 y el `null` de URL falsa).
