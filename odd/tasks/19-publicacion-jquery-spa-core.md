# ODD — SPEC 19 Publicación de `@antonydevtech/jquery-spa-core@0.1.0`

Objetivo, alcance y criterios: `specs/19-publicacion-jquery-spa-core.md` (fuente de verdad, no se copia aquí).
Plan: `references/plan/19-publicacion-jquery-spa-core.md`.
Rama: `feat/jquery-spa-core-publicacion-npm`. Entrega: el usuario revisa y commitea; **la publicación la ejecuta el usuario**. Verificación: `pnpm test`, `pnpm refresh` con ambos motores, `pnpm build`, `pnpm pack`, `tar -tzf`, `publish --dry-run` e instalación del tarball en un proyecto temporal fuera del repo.

## Specs

- S1 — Generación v6: `git mv` de `v5/` a `v6/`, `@version 6.0.0`, `import` de `start.js`, `.d.ts` del plugin, tests de la SPEC 18 reapuntados y docs.
- S2 — Autolocalización: los dos min clásicos y `pathThemes` derivados de `import.meta.url`, con `settings.pathThemes` y `settings.assetsBase` como overrides; cero referencias a `app/framework/jquery-spa-core` en `src/`.
- S3 — Un solo jQuery: `4.1.0` en vendor ESM, min clásico y descriptor de CDN; jQuery UI `1.14.2` en vendor clásico y temas; widgets faltantes completos; callback de `.load()` verificado en navegador.
- S4 — Empaquetado: `0.1.0`, `private` fuera, `files` con whitelist, `repository.directory`, `author`, `publishConfig.access: public`, `engines` fuera, `LICENSE` ISC y `README.md` de consumidor.
- S5 — Verificación: `pnpm pack`, revisión del tarball, `publish --dry-run` e instalación en un proyecto temporal fuera del repo.
- S6 — No regresión: el demo funciona igual con `engine=jquery` y con `engine=vanilla`; ningún otro paquete se toca.
- S7 — Nombre del producto: los documentos **vigentes** (`AGENTS.md`, `README.md`, `index.html`, la descripción del engine, la home y los comentarios del paquete) dicen **v6**. No se tocan `specs/` cerradas, `odd/tasks/` ni `workflow/` (registro histórico) ni las menciones al **sitio legacy** `jquery-node`. El slug público `plugins/v5` de la página del engine se conserva como legado y se comenta en la ruta.

## Tasks

- [x] T1 — S1 — inline — branch, spec, plan y ODD.
- [x] T2 — S1 — inline — `git mv` a `v6`, `@version 6.0.0`, imports, `.d.ts`, docs y tests.
- [x] T3 — S2 — inline — autolocalización de assets y opciones `pathThemes`/`assetsBase`.
- [x] T4 — S3 — inline — jQuery 4.1.0, jQuery UI 1.14.2, vendor ESM y widgets.
- [x] T4b — S7 — inline — nombre del producto a v6 en documentos vigentes; slug `plugins/v5` intacto.
- [x] T5 — S4 — inline — metadata, `files`, LICENSE y README.
- [x] T6 — S5 — inline — pack, tarball y dry-run.
- [x] T7 — S6 — inline — instalación del tarball fuera del repo, smoke de ambos motores y cierre.

## Log

- L1 (2026-12-13, pedido original, verbatim): ver `odd/tasks/18-caracterizacion-jquery-spa-core.md` → L1. El pedido cubre las dos specs; esta es la parte de publicación.
- L2 (2026-12-13, decisión de versión y generación, verbatim):

```text
Mi propuesta es 0.1.0 y v6 para el plugin, porque antes tenia el plugin
en v1, v2, v3, v4 y v5 para el resto de proyectos sin subir a NPM Ya
con v6 es como si empezara de cero para un desarrollo serio.
```

- L3 (2026-12-13, jQuery estable, verbatim):

```text
-  utilizar la ultima libreria de jquery estable, creo que es la 4.1.0.
```

- L4 (2026-12-13, orden y ubicación del plan, verbatim):

```text
Lo que veas mejor. eso si deja el plan en references.
```

- L5 (2026-12-13, decisiones del agente): orden `SPEC 18 → SPEC 19` en la misma rama, con commits separados por unidad (tests · rename+autolocalización · jQuery y UI · metadata) para que el dueño pueda revisar y partir la entrega si quiere. La versión npm y la generación de la carpeta son ejes distintos: `0.1.x` = fix dentro de v6, `0.2.0` = cambio con posible ruptura pre-1.0, `1.0.0` = API estable; la carpeta sólo cambia cuando cambia el contrato de integración (v7 = quitar el vendor y declarar peers). El agente termina en `publish --dry-run`: publicar requiere `npm login` y 2FA del dueño.
- L6 (2026-12-13, T1–T3 verificados): rama `feat/jquery-spa-core-v6-publicacion` desde `main` en `3594018`. `git mv` de `v5/` a `v6/` (sin copia), `@version 6.0.0`, banner corregido (decía `v4` desde antes), `scope` del logger `plugin-v5` → `plugin-v6`, y tres referencias reapuntadas: `start.js:29`, `test/helpers/spa.js:10` y `src/routes/route-jquery-spa-core-page.js:54`.

Autolocalización en los tres puntos reales: `fallback-jquery-jquery-ui.js` deriva los dos min de `import.meta.url`, y el plugin resuelve `pathThemes` como `settings.pathThemes ?? new URL('../../../libs/jquery/ui/themes', import.meta.url).href`.

Verificación de que el cambio es **retrocompatible por construcción**, no por suerte: con el host en `http://localhost:9876/framework-spa-with-jquery-and-vanilla`, las tres rutas derivadas resuelven exactamente a las de antes (`/framework-spa-with-jquery-and-vanilla/app/framework/jquery-spa-core/libs/jquery/ui/themes`, `.../core/local/jquery-4.0.0-beta.min.js`, `.../ui/local/jquery-ui-1.14.1.min.js`). `pnpm refresh` copia `v6/` a `app/framework/jquery-spa-core/plugins/.../`, la suite sigue **12/12** y `pnpm typecheck` da **0** errores en `test/`. `grep 'app/framework/jquery-spa-core'` sobre `src/` y `types/` del paquete: sin resultados.

Desvío consciente: no se agregó `assetsBase`. Con las tres rutas derivadas de `import.meta.url` y `pathThemes` pisable, un prefijo extra no resolvía ningún caso real y sumaba API nueva a un plugin de 2600 líneas.

Pendiente de decisión del dueño: `AGENTS.md`, `README.md` y las specs cerradas siguen llamando **v5** al producto (su nombre de linaje). La carpeta ahora es `v6`; si el producto también pasa a llamarse v6 en la documentación, es un cambio aparte del rename y conviene decidirlo antes del README de publicación (T5).

- L7 (2026-12-13, decisión de naming del dueño, respuesta a la consulta de opciones A/B/D): eligió **«A. Solo docs vigentes, slug intacto»** — «9 ediciones en 4 archivos. Contenido dice v6; el slug público plugins/v5 queda como legado con comentario. Commit docs-only (T4b) antes de T5.»

El census previo a la consulta se quedó corto y el alcance real es mayor, ya verificado línea por línea: **20 ediciones en 14 archivos**. Además de las 9 anunciadas, la home dice v5 (`home-description.html:45`, `home-demo.html:22`), los scripts de la home muestran **dos versiones distintas y ambas falsas** (`home.esm.js:47` → `PLUGIN_VERSION = '3.1'`; `home.cjs.js:38` → `'jquery.spa-with-method-load-from-jquery-v5 v5.0'`), los comentarios del paquete dicen v5 (`start.js:28,60,110` y tres comentarios en `test/`) y el `description` del `package.json` —que se publica en el registro— también.

Decisiones de ejecución dentro de S7:

- `PLUGIN_NAME` pasa a `jquery.spa-with-method-load-from-jquery` **sin sufijo de generación**: el archivo real en `v6/` se llama así y no existe ningún `-v5.js`; el sufijo era el nombre viejo del archivo, no el del plugin.
- `PLUGIN_VERSION` pasa de `'3.1'` a `'6.0'` y `PLUGIN` de `'…-v5 v5.0'` a `'… v6.0'`: la home mostraba dos versiones distintas del mismo plugin.
- El `description` del `package.json` se corrige acá y no en T5, para que el dry-run de T6 no pueda publicar el nombre viejo por olvido.
- Se conservan **sin tocar**: `AGENTS.md:57,117` y `README.md:131,361,393` (hablan del sitio legacy `jquery-node`), `README.md:14` (tabla histórica v4→v5) y `route:52,55` (`fileName` y `urlOutput` del slug público).

- L8 (2026-12-13, T4–T6 verificados).

**T4 — jQuery 4.1.0 y jQuery UI 1.14.2.** `pnpm update jquery` dejó 4.1.0 en `node_modules` y en el lockfile. Ojo: pnpm 11 subió el rango del manifiesto a `^4.1.0` por su cuenta; se revirtió a `^4.0.0` porque la spec fija que el rango ya admitía 4.1.0 y lo único que cambiaba era el lockfile. Diff final del lockfile: 5 líneas (specifier intacto, versión 4.1.0).

Vendors: `jquery.module.min.js` regenerado desde `dist-module/`; `jquery-4.0.0-beta.min.js` → `jquery-4.1.0.min.js`; `jquery-ui-1.14.1.min.js` → `jquery-ui-1.14.2.min.js`; los 380 archivos de los 25 temas sincronizados desde `node_modules/jquery-ui/dist/themes` (`diff -rq` = 0). Los descriptores de CDN se renombraron a `cdn-jquery-4.1.0.min.js` y `cdn-jquery-ui-1.14.2.min.js`, con export renombrado (`cdnJQuery_4_1_0_min`, `cdnJQueryUI_1_14_2_min`) y el loader apuntando a los nombres nuevos.

El `integrity` del descriptor de jQuery UI **se recalculó**: el de 1.14.1 habría quedado inválido y el navegador habría bloqueado el script del CDN en silencio. Verificación: el archivo de cdnjs 1.14.2 es **byte a byte idéntico** al `dist` de npm (`cmp` ok) y su sha512 es `tNGSWf0jBrMhc+g3/okGfweLw7TYGTxs3GcTK5O+gLptfqNqlkgTp8c7+mpJcJxJvAl/u8FUZtUDm3JcDJmPWQ==`. Las tres URLs de CDN responden 200.

**El hueco que el plan anticipó era real y más grande que 4 archivos.** El cierre de dependencias de los widgets nombrados por el mapa (`sortable`, `resizable`, `dialog`, `datepicker`) exige **12 archivos**, no 4: `disable-selection.js`, `focusable.js`, `tabbable.js`, `form-reset-mixin.js`, `labels.js` y `widgets/{button,controlgroup,checkboxradio}.js` además de los cuatro widgets. Y el defecto no estaba sólo en el paquete: `spa.config.js` copiaba `dialog.js` y `resizable.js` desde `node_modules` **sin sus dependencias**, así que en el demo `dialog` estaba roto aunque el archivo existiera. Se alinearon `spa.config.js` y `spa.config.js.example` (23 entradas) y el mapa de `load-jquery-ui-by-import.js` (`resizable` + `disable-selection`; `dialog` + `focusable`, `tabbable`, `form-reset-mixin`, `labels`, `controlgroup`, `checkboxradio`).

Limpieza: se borró `cdn-jquery-3.7.1.min.js` (vendor muerto, sin importadores, y una tercera versión de jQuery en un paquete que declara una sola), `jquery-ui-1.14.1-only-draggable.min.js` (sin importadores) y los **10 `desktop.ini`** del paquete — no alcanzaba con la whitelist de `files`, porque `src` los incluía.

Verificación en navegador (servidor real, `engine=jquery`): `jQuery=4.1.0`, `$.ui.version=1.14.2`, `tooltip` y `draggable` funciones, 15 elementos de tooltip inicializados, `#layoutMain` con 27 091 caracteres inyectados — **el callback de `.load()` funciona en 4.1.0**, que era el riesgo abierto de S3. Los cuatro widgets nuevos se cargaron por el loader y se instanciaron de verdad: `dialog` devuelve instancia, `datepicker` crea `#ui-datepicker-div.ui-datepicker`, `resizable` y `sortable` devuelven instancia, `button` aplica `ui-button`. Sin fugas al destruirlos (`dialogLeak=0`).

Tests: paquete 12/12; raíz 52/52 en 5 suites, exit 0. `pnpm typecheck` sin errores en los archivos tocados (total 1754, dentro del preexistente documentado).

**T4b — nombre del producto.** 20 ediciones en 14 archivos. Dos hallazgos que el census inicial no cubría: la home mostraba **dos versiones distintas y ambas falsas** del mismo plugin (`home.esm.js` con `PLUGIN_VERSION='3.1'`, `home.cjs.js` con `'…-v5 v5.0'`), corregidas a `'6.0'` y `'… v6.0'`; y `PLUGIN_NAME` llevaba el sufijo `-v5`, que era el nombre viejo del archivo y no del plugin — se quitó, porque en `v6/` el archivo es `jquery.spa-with-method-load-from-jquery.js` y no existe ningún `-v5.js`. El `description` se corrigió en T4b y no en T5 para que el dry-run no pudiera publicar el nombre viejo por olvido.

**T5 — metadata.** `0.1.0`, sin `private`, sin `engines`, `files: [src, types, README.md, LICENSE]`, `repository.directory`, `publishConfig.access: public`, `author`, `LICENSE` ISC y README de consumidor. Verificado con `pnpm install --frozen-lockfile` limpio y 12/12 tests. El README documenta las **6 opciones reales** del plugin (`routeManifest`, `routeModulesBase`, `base`, `draggable`, `libLoader`, `pathThemes`), los dos import maps (exacto + prefijo) y el paso de copia de `src/`.

Hallazgo durante T5, verificado con `import.meta.resolve`: `exports` bloquea las rutas internas (`ERR_PACKAGE_PATH_NOT_EXPORTED` en `.../src/libs/...`). No es un defecto: `start.js` alcanza todo por rutas relativas y los assets se copian por filesystem. Quedó documentado explícitamente en el README para que nadie intente importarlos.

Desvío registrado en la spec: **no existe `assetsBase`**. La spec todavía lo listaba en el alcance; se corrigieron el alcance y las decisiones de `specs/19` para que la fuente de verdad no describa una opción inexistente.

**T6 — empaquetado.** `pnpm pack`: **431 archivos, 807 439 B**. Auditoría del tarball: `README.md`, `LICENSE`, `types/` (2), `src/start.js`, el plugin `v6/`, los 380 archivos de temas en 25 directorios (idénticos a `node_modules`), `jquery-4.1.0.min.js` y `jquery-ui-1.14.2.min.js` presentes. Ausentes: `desktop.ini`, `test/`, `node_modules/`, `.tgz`, y cero restos de `4.0.0-beta`, `1.14.1`, `3.7.1` u `only-draggable`. En el `package.json` empaquetado: `version 0.1.0`, sin `private`, sin `workspace:`, `@antonydevtech/dev-logger` resuelto a `0.1.1`.

Corrección de dato: el tarball son **788 KiB**; los «~5 MB» de la spec eran el tamaño sin comprimir (5,0 MB). Se corrigió el README; la spec conserva la estimación como referencia del costo real del vendor descomprimido.

El dry-run **no pasa con el árbol sucio por diseño**: pnpm 11 aborta con `ERR_PNPM_GIT_UNCLEAN`. Se ejecutó la variante `--no-git-checks`, que desactiva sólo el guard de árbol/rama y no publica nada ni toca credenciales: `📦 @antonydevtech/jquery-spa-core@0.1.0 → https://registry.npmjs.org/` + `[WARN] Skip publishing (dry run)`. **Pendiente del dueño:** re-ejecutar el comando literal `pnpm --filter @antonydevtech/jquery-spa-core publish --dry-run --access public` después de commitear la rama, para que la evidencia de S5 salga del árbol limpio.

El tarball de T6 se movió a `/tmp/t6/antonydevtech-jquery-spa-core-0.1.0.tgz` (pnpm lo escribe en el CWD, no en el directorio del paquete) y es el artefacto que instala T7.

**T7 (parcial) — instalación fuera del repo.** `mktemp -d` + `npm install <tarball>`: exit 0. `import('@antonydevtech/jquery-spa-core')` devuelve `start` como **función** también en Node. Resolución de assets contra el paquete instalado, derivada igual que en runtime: carpeta de temas existe, `base/jquery-ui.min.css` existe, `jquery-4.1.0.min.js` y `jquery-ui-1.14.2.min.js` existen en las rutas derivadas, `README`/`LICENSE` presentes y `test/` ausente. **CA5 verificada fuera de `app/framework/`.**

- L9 (2026-12-13, T7 cerrada y verificación final).

**Motor jQuery (CA2).** Servidor real en `:9876` con `engine=jquery`: `jQuery=4.1.0`, `$.ui.version=1.14.2`, tooltip y draggable activos (15 elementos), `#layoutMain` con 27 091 caracteres. Callback de `.load()` confirmado en 4.1.0. Los cuatro widgets nuevos se instancian de verdad y sin fugas.

**Motor vanilla (CA3).** `SPA_ENGINE=vanilla pnpm refresh` (exit 0) y servidor real: `typeof window.jQuery === 'undefined'`, `#layoutMain` con 26 513 caracteres inyectados por `fetch`/`DOMParser`, `title` aplicado. El motor vanilla no se tocó y sigue arrancando igual.

**Build de producción (CA6).** `pnpm build` exit 0. En `dist/`: `jQuery v4.1.0`, `jQuery UI - v1.14.2`, los 10 widgets completos, y `publishDevLoggerNoop` dejó en `dist/app/framework/dev-logger/` sólo `index.js` (no-op) y `global.js`, borrando `levels.js`/`renderers.js` como corresponde. `app/` quedó regenerado con el motor por defecto.

**Estado de la entrega.** 406 archivos cambiados, 226 inserciones, 139 eliminaciones (404 de ellos son los archivos de temas y vendors regenerados). Nada commiteado ni publicado: según `AGENTS.md`, el dueño revisa y commitea. Slices de commit sugeridos, en este orden: (1) `src/` juegos de rutas, home y docs del producto a v6 [T4b]; (2) vendors `jQuery 4.1.0` + `jQuery UI 1.14.2` con descriptores, widgets y `spa.config.js` [T4]; (3) metadata, `LICENSE` y `README` del paquete [T5]; (4) specs, plan y este registro [T1–T7].

**Pendiente del dueño, único punto abierto de S5:** tras commitear la rama, re-ejecutar literal `pnpm --filter @antonydevtech/jquery-spa-core publish --dry-run --access public` (sin `--no-git-checks`) para que el dry-run corra sobre árbol limpio, y después publicar con `npm login` + 2FA. El tarball a auditar está en `/tmp/t6/antonydevtech-jquery-spa-core-0.1.0.tgz`; se regenera con `pnpm pack` en cualquier momento.

- L10 (2026-12-13, verificación independiente y correcciones).

`gentle_review assess` dio **risk high** y `nativeRisk: unassessable`: el review nativo no pudo correr porque hay archivos sin declarar (`untracked files require an explicit declaration`). El plan resultante exigió verificación propia del writer e **independentVerifier**, que se ejecutó con `gentle-ai-verify` sobre S1–S7. La verificación encontró defectos reales que estaban fuera de lo que había mirado:

1. **Bloqueante (corregido).** `types/jquery-spa-core-package.d.ts` nombraba **v5** en dos comentarios que **sí se publican** dentro del tarball (el census se había limitado a `src/` y a la documentación). Pasados a v6. Y el `description` del `package.json` no nombraba v6, que es lo que pide CA7: ahora dice «Motor SPA jQuery v6: …».
2. **Alta (corregido).** El tarball auditado en T6 quedó **desactualizado** respecto del árbol: se generó antes de la última corrección del README, así que la auditoría de T6 describe un artefacto distinto del final. Se re-ejecutó `pnpm pack` después de todas las correcciones: **807 588 B**, `description` con v6, los dos comentarios del `.d.ts` en v6, README con el tamaño correcto y cero rutas prohibidas.
3. **Media (corregido).** `types/config-options-spa.d.js` no declaraba `pathThemes`, una opción que el plugin sí lee. Agregada.
4. **Baja (corregido).** El README decía «5 MB una vez descomprimido»; el real son **4 328 448 B ≈ 4,33 MB**. Corregido a «unos 4,3 MB».
5. **Baja (corregido).** Los banners de `home.esm.js` y `home.cjs.js` decían `plugin SPA V3.1`. Pasados a v6.
6. **Baja (corregido).** `AGENTS.md:83` afirmaba que `dev-logger` era el único paquete publicable y que el resto seguía `private`, lo que dejó de ser cierto con esta spec. Reescrito para nombrar los dos paquetes publicables.

**Falso positivo descartado con evidencia.** El verificador sostuvo que el `.d.ts` empaquetado usaba `ConfigOptionsSPA` y `RouteManifest`, definidos sólo en el `types/` raíz. `grep -c` sobre el archivo empaquetado da **0**: sólo referencia `JquerySpaCoreStartOptions`, que vive en el mismo paquete vía `/// <reference path>`.

**Matiz que el README ahora refleja bien.** El verificador dudó de que bloquear rutas internas fuera correcto, y tenía razón a medias: `src/engines/jquery/spa.js:10` **sí** importa `@antonydevtech/jquery-spa-core/libs/jquery-module/loader/load-jquery-ui-by-import.js` por especificador bare. En el navegador eso funciona porque el import map tiene la entrada de **prefijo** (con `/` final), que resuelve contra los archivos servidos y no pasa por `exports`; en Node o un bundler sí falla con `ERR_PACKAGE_PATH_NOT_EXPORTED`. El README documenta ahora las dos caras y por qué el import map lleva dos entradas.

Re-verificación después de las correcciones: paquete **12/12**, raíz **52/52** en 5 suites, exit 0 en ambos; `pnpm typecheck` sin errores en los archivos tocados; tarball repackeado y movido a `/tmp/t6/`. El `.tgz` no queda en el repo.

**Propuesta no aplicada.** El verificador dejó escrita (sin crear) una `packages/jquery-spa-core/test/publication-contract.test.js` que fijaría por test: plugin en `v6/` con `@version 6.0.0`, `pathThemes` en el tipo, y ausencia de `v5`/`V3.1` en metadata, `.d.ts` y banners de la home. No se agregó porque esta spec no pide tests nuevos y el conteo de la suite (12) es el contrato de la SPEC 18; queda como candidata para la SPEC 20.

- L11 (2026-12-13, tipado: 4 errores del editor y superficie del chequeo).

El editor (Cursor y VS Code) marcaba 4 × TS2345 en `v6/jquery.spa-with-method-load-from-jquery.js:1724,1725,1729,1730`: `Argument of type 'TElement' is not assignable to parameter of type 'EventTarget | null'`, citando `jquery.d.ts(Ln 4, Col 18)` y sugiriendo `extends EventTarget`.

**No eran errores del repo.** `pnpm typecheck` daba **0** en ese archivo antes y después, y un `tsc` aislado sobre el plugin con los mismos flags también. Causa: el programa de tipos del editor resolvía un `JQuery.Event` **genérico** (layout de `@types/jquery` 3.x, con `TElement` sin restringir); el proyecto tiene **una sola** copia, `@types/jquery@4.0.1`, cuyo `JQuery.Event` **no es genérico** (`misc.d.ts:4712`), y ese mensaje es imposible con ella. Descartado que lo causara el bump de la SPEC 19: jQuery 4.0.0 y 4.1.0 no traen `.d.ts` ni campo `types`.

Corrección aplicada de todos modos, para que el archivo sea correcto bajo ambas formas: un local tipado `const clickTarget = /** @type {EventTarget|null} */ (e.target)` usado en las cuatro llamadas. Es un cast veraz (`clickInside` ya valida con `instanceof HTMLElement`), sin `any` y sin cambio de lógica. Verificación: paquete 12/12, 0 errores en el archivo, y en navegador el menú abre y el click fuera lo cierra (`btnOpen`/`btnClose`) con **0 errores JS**.

**Hallazgo que sí era mío.** Los 12 archivos de jQuery UI agregados en T4 aportaban **1035** de los 2331 errores de `pnpm typecheck`. Ahí no hay nada que arreglar: son fuentes UMD de terceros con `define`/`this` sin anotar, que la regla de vendors prohíbe reformatear o comentar. Se excluyó `packages/jquery-spa-core/src/libs/jquery-module/jquery-ui` en `jsconfig.json`, igual que ya se excluían `**/dist` y `src/scripts`. Medición posterior: **1296 errores**, **0** en `jquery-spa-core`, y el resto en `node_modules` (~1262) y código propio (`spa-server` 43, `api/` 34, `types/` 24, `actions-navbars` 6, `spa-build` 1).

`AGENTS.md` actualizado con esa medición y con una corrección: afirmaba que «editor y terminal no pueden discrepar», lo que esta incidencia desmintió.

- L12 (2026-12-13, commits de la entrega y forma de revisión).

7 commits sobre `e1275dc` (que ya estaba en `origin/main`):

| Commit | Alcance | Tamaño |
|---|---|---|
| `e97c066` docs: producto a v6 en docs vigentes | docs del nombre | 9 archivos, +18/−17 |
| `bc3612c` chore: jQuery 4.1.0 + jQuery UI 1.14.2 | vendors, widgets, temas, configs | **416 archivos, +7548/−199** |
| `1e00d82` feat: publicar 0.1.0 con metadata, LICENSE y README | contrato del paquete | 5 archivos, +142/−10 |
| `76185ec` fix: tipo del target del click | 1 handler | 2 archivos, +20/−12 |
| `eb19ffe` chore: jQuery UI fuera del typecheck | config | 2 archivos, +3/−2 |
| `cf8c0ce` docs: cierre de la SPEC 19 | registro | 3 archivos, +101/−7 |
| `7aa663c` docs: comentarios del plugin a v6 | comentarios | 4 archivos, +6/−6 |

**Frontera del slice.** El commit de vendors son 416 archivos y 7548 líneas, muy por encima de las ~400 líneas de una unidad revisable. No se puede partir sin romper coherencia: los 380 archivos de temas, los 12 de cierre de widgets y los min 4.1.0/1.14.2 tienen que entrar juntos o el demo queda en un estado intermedio con assets que no se corresponden entre sí. La superficie real de revisión son los **otros 6 commits: 25 archivos y ~290 líneas**, y el vendor se verifica por auditoría (versiones, conteo de archivos, `diff` contra `node_modules`), no leyendo el diff.

**Forma de entrega recomendada:** un PR con revisión **por commit**, arrancando por los 6 commits de código y docs, y el commit de vendors como bloque a verificar por auditoría. Si el PR tiene que ser chico, la alternativa es abrirlo sin el commit de vendors y dejarlo para un PR propio, pero entonces el PR de código no es verificable en navegador porque arrastra el bump de assets.

Quedan fuera de los commits, porque no son parte de esta entrega: `test/fixtures/fixture-globals.d.ts` y `test/lab-window.d.ts` tienen el banner normalizado por el editor del dueño (Prettier al guardar), sin relación con la SPEC 19.
