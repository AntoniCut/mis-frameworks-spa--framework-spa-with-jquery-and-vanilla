# SPEC 19 — Publicación de `@antonydevtech/jquery-spa-core@0.1.0` en npm

> **Estado:** Propuesta
> **Depende de:** SPEC 04 (`specs/04-jquery-spa-core.md`), SPEC 18 (`specs/18-caracterizacion-jquery-spa-core.md`)
> **Referencia:** `references/plan/19-publicacion-jquery-spa-core.md`
> **Fecha:** 2026-12-13
> **Objetivo:** Publicar `@antonydevtech/jquery-spa-core` como `0.1.0` con el plugin como generación **v6**, autolocalizado, con un solo jQuery `4.1.0`, metadata completa y tarball verificado. La publicación real la ejecuta el dueño.

## Por qué existe

Hoy el paquete funciona **sólo dentro de este monorepo**, porque el build lo copia a `app/framework/jquery-spa-core/` y tres líneas de código asumen esa ruta. Un consumidor que lo instale desde npm lo tendrá en `node_modules/` y ahí esas rutas dan 404: se rompen los themes de jQuery UI y el fallback local.

Además, el paquete está en `version: 0.0.0`, sigue `private`, no tiene `files`, README, LICENSE ni `repository`, y su árbol contiene **dos jQuery distintos**: el vendor ESM en `4.0.0` y el fallback clásico en `4.0.0-beta`.

Esta spec cierra la brecha entre "funciona en el demo" y "se puede instalar desde npm". Los tests de la SPEC 18 son el requisito de entrada: sin ellos, el rename a v6 y la autolocalización no tienen verificación.

## Alcance

**Entra:**

- Generación **v6**: mover `src/plugins/spa-with-method-load-from-jquery/v5/` a `v6/`, con banner y `@version` en `6.0.0`, el `import` de `start.js`, el `.d.ts` del plugin y las referencias en docs.
- Autolocalización de los seis puntos que asumen el host: los dos min clásicos (`fallback-jquery-jquery-ui.js:38,45`), los dos descriptores de CDN, `pathThemes` del plugin (`:1779`) y el vendor ESM del loader. La cobertura es `import.meta.url` más `settings.pathThemes` como override; **no se agregó `assetsBase`**, porque con las rutas derivadas del propio módulo y `pathThemes` pisable, un prefijo extra no resolvía ningún caso real y sumaba API nueva a un plugin de 2600 líneas.
- Un solo jQuery **4.1.0** en las tres copias (vendor ESM, min clásico local, descriptores de CDN) y jQuery UI **1.14.2** en el vendor clásico y sus temas.
- Empaquetado: `version: 0.1.0`, `private` fuera, `files` con whitelist, `repository`, `author`, `publishConfig.access`, `engines` fuera, `LICENSE`, `README.md` orientado al consumidor.
- Verificación: `pnpm pack`, revisión del tarball, `publish --dry-run` e instalación del tarball en un proyecto temporal fuera del repo.

**Fuera de alcance:**

- **Publicar de verdad.** El dueño ejecuta `pnpm publish` con `npm login` y 2FA. Esta spec termina en el dry-run.
- Quitar el vendor y declarar `jquery`/`jquery-ui` como peers: eso es la generación **v7**, no esta.
- Cambiar la API del plugin, sus opciones o su comportamiento.
- Los demás paquetes del workspace: siguen `private` y sin tocar.

## Contrato

### Versión y generación

Son dos ejes distintos y conviene no mezclarlos otra vez:

| Eje | Valor | Qué cambia |
|---|---|---|
| Versión npm del paquete | `0.1.0` | `0.1.x` = fix dentro de v6 · `0.2.0` = cambio con posible ruptura (pre-1.0) · `1.0.0` = API declarada estable |
| Generación de la carpeta | `v6` | Cambia sólo cuando cambia el **contrato de integración** (por ejemplo v7: jQuery como peer, sin vendor) |

Regla que queda escrita: la carpeta dice **qué generación del plugin es**, la versión dice **qué versión del paquete es**. `v1`–`v5` fueron proyectos internos nunca publicados; `v6` es la primera generación publicada.

### Puntos que hoy asumen el host

| Archivo | Línea | Hoy | Debe pasar a |
|---|---|---|---|
| `src/libs/jquery/loaders/fallback-jquery-jquery-ui.js` | 38 | `'app/framework/jquery-spa-core/libs/jquery/core/local/…'` | URL derivada de `import.meta.url` |
| `src/libs/jquery/loaders/fallback-jquery-jquery-ui.js` | 45 | `'app/framework/jquery-spa-core/libs/jquery/ui/local/…'` | ídem |
| `src/plugins/…/v6/…js` | 1779 | `${settings.base}/app/framework/jquery-spa-core/libs/jquery/ui/themes` | `new URL('../../../libs/jquery/ui/themes', import.meta.url)` con `settings.pathThemes` opcional |
| `src/libs/jquery-module/loader/load-jquery-by-import.js` | 26 | ya relativo (`new URL('../jquery/…', import.meta.url)`) | sin cambio: queda como referencia del patrón |

El resultado es **retrocompatible por construcción** en este repo: el paquete vive en `app/framework/jquery-spa-core/`, así que `import.meta.url` resuelve exactamente la misma ruta que hoy. Donde no coincida (un consumidor con otro layout), manda `settings.pathThemes` / `settings.assetsBase`.

### Un solo jQuery

| Copia | Hoy | Debe quedar |
|---|---|---|
| `src/libs/jquery-module/jquery/jquery.module.min.js` (vendor ESM) | **4.0.0** (78651 bytes, igual que `node_modules`) | **4.1.0** regenerado desde `node_modules/jquery/dist-module/` |
| `src/libs/jquery/core/local/jquery-4.0.0-beta.min.js` | **4.0.0-beta** | `jquery-4.1.0.min.js` desde `node_modules/jquery/dist/` |
| `src/libs/jquery/core/cdn/cdn-jquery-4.0.0.min.js` | descriptor de CDN `4.0.0` | `4.1.0` |
| `src/libs/jquery/ui/local/jquery-ui-1.14.1.min.js` | **1.14.1** | `jquery-ui-1.14.2.min.js` |
| `src/libs/jquery/ui/themes/**` | **1.14.1** | **1.14.2** |
| `node_modules` (runtime ESM) | `jquery` 4.0.0, `jquery-ui` 1.14.2 | `jquery` 4.1.0 |

El rango de la raíz ya es `"jquery": "^4.0.0"` y `"jquery-ui": "^1.14.2"`: **admite 4.1.0 sin tocar el manifiesto**. Lo que fija 4.0.0 es el lockfile, así que el salto es `pnpm update jquery`, no un cambio de rango.

`$.fn.load()` **existe en 4.1.0** (verificado sobre el build de `unpkg.com/jquery@4.1.0`). Lo que hay que validar en el navegador es el contrato del callback `(responseText, textStatus, xhr)` que usa la FASE 1.

### Metadata y tarball

```json
{
    "version": "0.1.0",
    "files": ["src", "types", "README.md", "LICENSE"],
    "publishConfig": { "access": "public" },
    "repository": { "type": "git", "url": "…", "directory": "packages/jquery-spa-core" }
}
```

- `private` fuera (hoy `true`). Sin `engines` (es un paquete de navegador; `node >=24` es un resto del monorepo).
- `files` deja afuera los **10 `desktop.ini`**, `test/`, `node_modules/` y `.tgz` sueltos.
- `@antonydevtech/dev-logger: workspace:*` lo reescribe pnpm al empaquetar; el tarball lleva el rango real y `0.1.1` ya está publicado.
- `LICENSE` ISC en el directorio del paquete, igual que en `dev-logger`.
- Costo conocido y aceptado: el tarball ronda los **5 MB** por el árbol de vendors. Es el precio de la generación autocontenida; v7 lo revierte.

## Plan de implementación

Seis tareas, detalladas en `references/plan/19-publicacion-jquery-spa-core.md`:

1. Generación v6 y docs.
2. Autolocalización de assets y `assetsBase`/`pathThemes`.
3. jQuery 4.1.0 y jQuery UI 1.14.2 en las tres copias, más el vendor ESM y los widgets faltantes.
4. Metadata, `files`, LICENSE y README.
5. `pnpm pack`, revisión del tarball y `publish --dry-run`.
6. Instalación del tarball en un proyecto temporal fuera del repo y smoke de ambos motores.

## Criterios de aceptación

- **CA1** `pnpm test` de la raíz verde, incluidos los tests de la SPEC 18 reapuntados a `v6/`.
- **CA2** Con `SPA_ENGINE=jquery` el demo funciona igual que antes del cambio: home, demo con themes de jQuery UI, back/forward y URL inexistente.
- **CA3** Con `SPA_ENGINE=vanilla` el demo sigue arrancando igual (no se toca, no se rompe).
- **CA4** No queda ninguna referencia a `app/framework/jquery-spa-core` hardcodeada en `src/`; sólo resolución relativa u opciones del host.
- **CA5** Una copia del paquete que no esté en `app/framework/jquery-spa-core/` resuelve sus assets igual (se verifica con la instalación del tarball en un proyecto temporal).
- **CA6** `pnpm pack` produce un tarball sin `desktop.ini`, sin `test/` ni `node_modules/`, y `publish --dry-run` responde el destino correcto.
- **CA7** Los documentos vigentes del repo nombran **v6** al producto y el `description` del `package.json` también; no queda ningún `v5` que nombre este producto, mientras el slug `plugins/v5` y las menciones al **sitio legacy** `jquery-node` siguen intactos.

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

La instalación del tarball se hace en un directorio temporal **fuera** del repo, con `npm install` local, y se borra al terminar.

## Decisiones

- **`0.1.0` y `v6`**, por decisión del dueño: `v1`–`v5` fueron proyectos internos nunca publicados y `v6` marca el inicio del desarrollo publicado.
- **Mover, no copiar.** `git mv` de `v5/` a `v6/`; el historial queda en git y no se mantienen dos generaciones vivas.
- **Autolocalizar con `import.meta.url`** en lugar de exigir una tarea de copia con ruta fija.
- **Un solo jQuery 4.1.0**, incluido el vendor clásico, para no publicar una beta como respaldo.
- **El vendor se publica**, con el costo de tamaño asumido. Quitarlo es v7.
- **Sin `assetsBase`.** La autolocalización se resuelve con `import.meta.url` y `settings.pathThemes` como override; un prefijo extra no cubría ningún caso real y sumaba API nueva.
- **El nombre del producto pasa a v6 en los documentos vigentes.** La carpeta ya es `v6/` y el código declara `@version 6.0.0`; un documento vivo que diga v5 describe código que no existe. El rename alcanza sólo las superficies vivas (`AGENTS.md`, `README.md`, `index.html`, la descripción del engine, la home y los comentarios del paquete) y **no** toca `specs/` cerradas, `odd/tasks/` ni `workflow/`, que son registro histórico de decisiones ya tomadas. `v5` se conserva donde nombra al **sitio legacy** (`jquery-node`), que es otro producto.
- **El slug público `plugins/v5` no se mueve.** `route-jquery-spa-core-page.js` genera la página del engine en `markdown-shiki/plugins/v5/`; renombrar ese slug cambia una URL pública (ítem 3 de riesgo) y exige regenerar `markdown-shiki/`. El contenido pasa a v6; el slug queda como legado y así se comenta en la ruta.
- **El agente no publica.** El cierre es el dry-run más la orden exacta para el dueño.

## Riesgos

- **Riesgo de contrato (ítem 3 de la lista del repo).** La ruta `v6/` y el nombre del paquete quedan **congelados al publicar**: moverlos después exige versión nueva. Mitigación: decidir y revisar antes del `pnpm publish`, no después.
- **Riesgo de entrega (ítem 5).** Publicar es irreversible: una versión no se puede reemplazar, sólo deprecar. Mitigación: dry-run, revisión del tarball e instalación en un proyecto temporal antes.
- **`$.fn.load()` en 4.1.0.** El método existe, pero el callback puede haber cambiado. Mitigación: smoke con una vista real en `engine=jquery` como primera verificación después del bump.
- **Themes de jQuery UI.** Regenerar 26 temas desde `node_modules/jquery-ui` es fácil de hacer a medias. Mitigación: comparar el listado de directorios y el conteo de archivos contra el paquete instalado.
- **Tamaño del tarball (~5 MB).** Aceptado y documentado en el README. Si molesta, v7.

## Qué **no** entra en esta spec

No se publica, no se quita el vendor, no se agregan peers, no se cambia la API del plugin, no se tocan los otros paquetes y no se crea `app/` ni `dist/` a mano.
