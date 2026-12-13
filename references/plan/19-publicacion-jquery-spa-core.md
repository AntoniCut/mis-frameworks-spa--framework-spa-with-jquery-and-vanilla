# Plan — Publicación de `@antonydevtech/jquery-spa-core@0.1.0`

> Estado: propuesto (2026-12-13)
> Spec: `specs/19-publicacion-jquery-spa-core.md`
> Rama: `feat/jquery-spa-core-publicacion-npm`

## Contexto

- El paquete está en `version: 0.0.0`, `private: true`, sin `files`, `repository`, README ni LICENSE.
- Tres archivos asumen que el paquete vive en `app/framework/jquery-spa-core/`:
  - `src/libs/jquery/loaders/fallback-jquery-jquery-ui.js:38,45` (los dos min clásicos),
  - `src/plugins/spa-with-method-load-from-jquery/v5/…js:1779` (`pathThemes`).
- Conteo de copias de jQuery (todas verificadas):
  - `src/libs/jquery-module/jquery/jquery.module.min.js` = **4.0.0** (78651 bytes, idéntico a `node_modules`).
  - `src/libs/jquery/core/local/jquery-4.0.0-beta.min.js` = **4.0.0-beta**.
  - `src/libs/jquery/core/cdn/cdn-jquery-4.0.0.min.js` = descriptor de CDN `4.0.0`.
  - `node_modules/jquery` = **4.0.0**; rango de la raíz `^4.0.0` (ya admite 4.1.0; lo fija el lockfile).
  - `node_modules/jquery-ui` = **1.14.2**; vendor clásico `1.14.1` (min + 26 temas).
- `$.fn.load()` existe en jQuery 4.1.0 (verificado sobre el build de unpkg).
- El mapa de widgets jQuery UI del loader nombra `sortable`, `resizable`, `dialog` y `datepicker`, pero en `src/libs/jquery-module/jquery-ui/ui/widgets/` sólo hay `draggable.js`, `mouse.js` y `tooltip.js`: el build los completa desde `node_modules/jquery-ui`, cosa que un consumidor de npm no tiene.
- pnpm reescribe `workspace:*` al empaquetar (verificado en la SPEC 17 con `dev-logger`).
- La receta de metadata ya existe y está verificada: SPEC 17.

## Decisión

- `0.1.0` + generación `v6`, con `git mv` (no copia).
- Autolocalización con `import.meta.url` y opciones `pathThemes` / `assetsBase` para pisar el default.
- Un solo jQuery **4.1.0** y jQuery UI **1.14.2**, incluido el vendor clásico.
- Tarball autocontenido (~5 MB): quitar el vendor es `v7`.
- El agente termina en `publish --dry-run`; publica el dueño.

## Estructura

```text
packages/jquery-spa-core/
├── LICENSE                          # ISC (nuevo)
├── README.md                        # orientado al consumidor (nuevo)
├── package.json                     # version 0.1.0, files, repository, author, publishConfig
├── src/
│   ├── start.js                     # import a v6
│   ├── plugins/spa-with-method-load-from-jquery/
│   │   ├── jquery-spa-plugin.d.ts   # path a v6
│   │   └── v6/                      # movido desde v5, @version 6.0.0
│   └── libs/
│       ├── jquery/
│       │   ├── loaders/fallback-jquery-jquery-ui.js   # min clásicos autolocalizados
│       │   ├── core/{cdn,local}/                      # 4.1.0
│       │   └── ui/{cdn,local,themes}/                 # 1.14.2
│       └── jquery-module/
│           ├── jquery/jquery.module.min.js            # 4.1.0
│           └── jquery-ui/ui/widgets/                  # widgets completos
└── types/
```

## Pasos

**T1 — Generación v6.** `git mv` del directorio `v5/` a `v6/`; subir banner y `@version` a `6.0.0`; reapuntar el `import` de `start.js:29`, el `/// <reference>` de `jquery-spa-plugin.d.ts` y los imports de los tests de la SPEC 18. Actualizar `specs/04`, `AGENTS.md` y `README.md` donde digan `v5`. Verificación: `pnpm test` verde y demo arrancando.

**T2 — Autolocalización.** En `fallback-jquery-jquery-ui.js`, derivar los dos min de `import.meta.url` (el archivo es ESM: `new URL('../core/local/jquery-4.1.0.min.js', import.meta.url)`). En el plugin, `pathThemes` por defecto `new URL('../../../libs/jquery/ui/themes', import.meta.url).href` con `settings.pathThemes` como override. No se agregó `assetsBase`: con las rutas derivadas del propio módulo y `pathThemes` pisable, un prefijo extra no cubría ningún caso real. Verificación: `grep -rn "app/framework" packages/jquery-spa-core/src` sin resultados, y el demo con themes andando.

**T3 — Un solo jQuery.** `pnpm update jquery` (el rango ya lo admite); regenerar `src/libs/jquery-module/jquery/jquery.module.min.js` desde `node_modules/jquery/dist-module/`; reemplazar el min clásico beta por `jquery-4.1.0.min.js`; actualizar el descriptor de CDN a 4.1.0 **y recalcular su `integrity`** (uno viejo hace que el navegador bloquee el script en silencio); regenerar `jquery-ui-1.14.2.min.js` y los 25 temas desde `node_modules/jquery-ui`; completar `libs/jquery-module/jquery-ui/ui/widgets/` con los widgets que el mapa nombra **y su cierre de dependencias** (`disable-selection`, `focusable`, `tabbable`, `form-reset-mixin`, `labels`, `button`, `controlgroup`, `checkboxradio`), y alinear `spa.config.js` con esa misma lista. Verificación: las tres copias reportan 4.1.0/1.14.2, y smoke con una vista real para confirmar el callback de `.load()` y que los cuatro widgets se instancian.

**T4 — Metadata y documentación.** `version: 0.1.0`, `private` fuera, `files: ["src","types","README.md","LICENSE"]`, `author`, `repository.directory`, `publishConfig.access: public`, `engines` fuera. `LICENSE` ISC. `README.md` con instalación, requisito de import map y de servir los assets, contrato de `start()`, opciones del plugin (`routeManifest`, `routeModulesBase`, `base`, `draggable`, `libLoader`, `pathThemes`, `assetsBase`), el paso de copia y la nota de tamaño. Verificación: `pnpm install --frozen-lockfile` sin cambios inesperados y `pnpm test` verde.

**T5 — Empaquetado.** `pnpm --filter @antonydevtech/jquery-spa-core pack`; revisar `tar -tzf` (sin `desktop.ini`, sin `test/`, sin `node_modules/`, con `types/`); ver que el `package.json` del tarball no tenga `private` ni `workspace:`; `publish --dry-run --access public`. Verificación: destino y versión correctos en el dry-run.

**T6 — Instalación fuera del repo.** Directorio temporal (`mktemp -d`, fuera del repo), `npm install <tarball>`, e importar `@antonydevtech/jquery-spa-core` verificando que `start` es función y que las rutas de assets resuelven contra el paquete instalado. Smoke final del demo con `engine=jquery` y `engine=vanilla`. Borrar el temporal y el `.tgz`.

## Verificación

```bash
pnpm --filter @antonydevtech/jquery-spa-core test
pnpm test
pnpm refresh && SPA_ENGINE=jquery pnpm dev
pnpm refresh && SPA_ENGINE=vanilla pnpm dev
pnpm build
pnpm --filter @antonydevtech/jquery-spa-core pack
tar -tzf antonydevtech-jquery-spa-core-0.1.0.tgz | sort
pnpm --filter @antonydevtech/jquery-spa-core publish --dry-run --access public
```

## Riesgos

- **Congelamiento al publicar.** Nombre y ruta `v6/` no se pueden corregir después sin versión nueva. La revisión final del tarball es obligatoria, no opcional.
- **Callback de `.load()`.** Subir a 4.1.0 sin abrir una vista con `components` deja la FASE 1 sin verificar.
- **Temas de jQuery UI regenerados a medias.** Comparar el listado y el conteo de archivos contra `node_modules/jquery-ui/dist/themes`, no confiar en el glob.
- **Widgets faltantes.** Si se completa `libs/jquery-module/jquery-ui/ui/widgets/` sin las dependencias de cada widget (`data.js`, `plugin.js`, `scroll-parent.js`), `dialog` sigue roto aunque el archivo exista.
- **Orden de commits.** Tests (SPEC 18) en un commit; rename + autolocalización en otro; jQuery y UI en otro; metadata y docs en otro. Un solo commit de 5 MB de vendors es irrevisable.

## Evidencia de cierre

Se anota en `odd/tasks/19-publicacion-jquery-spa-core.md`: conteo de tests, salida del `pack`, listado del tarball, respuesta del dry-run y resultado del smoke en ambos motores. La orden exacta de publicación queda escrita ahí para que el dueño la ejecute.
