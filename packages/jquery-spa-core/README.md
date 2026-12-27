# @antonydevtech/jquery-spa-core

Motor SPA para jQuery: el plugin **`spaWithMethodLoadFromJQuery`** (generación **v6**), los loaders de jQuery y jQuery UI, y `start()`. Carga vistas con `jQuery.load()`, resuelve rutas con un manifiesto ligero y trae **jQuery 4.1.0** y **jQuery UI 1.14.2** incluidos, sin peers ni instalación aparte.

- Versión del paquete: **0.1.2**. Generación del plugin: **v6**.
- Sin dependencias de runtime más allá de `@antonydevtech/dev-logger`.
- Pensado para navegador con **import maps** (o un bundler ESM). No requiere Node en el cliente.

## Instalación

```bash
npm install @antonydevtech/jquery-spa-core
```

## Qué incluye

| Parte | Contenido |
|---|---|
| jQuery | `4.1.0` en tres copias coherentes: módulo ESM, min clásico local y descriptor de CDN |
| jQuery UI | `1.14.2`: min clásico, temas completos y los widgets `draggable`, `mouse`, `sortable`, `resizable`, `dialog`, `datepicker`, `button`, `controlgroup`, `checkboxradio`, `tooltip` |
| `start()` | Carga jQuery, registra el plugin e invoca el arranque de tu sitio |
| Loaders | Vía ESM (`load-jquery-by-import`, `load-jquery-ui-by-import`) o vía clásica con fallback CDN → local |

## 1. Servir los assets

El paquete resuelve sus assets **desde su propia ubicación**, no desde una ruta fija, así que sólo tenés que dejar su `src/` en un directorio servido por tu web:

```bash
# ejemplo: public/framework/jquery-spa-core/
cp -r node_modules/@antonydevtech/jquery-spa-core/src \
      public/framework/jquery-spa-core/
```

Con esa copia, los temas de jQuery UI, el min clásico de jQuery y el fallback local se resuelven solos. Si servís los temas desde otro lugar, pasá `pathThemes`.

## 2. Declarar los import maps

Hacen falta dos especificadores: el paquete y su dependencia `@antonydevtech/dev-logger`. Van las dos formas, la exacta y la de prefijo:

```html
<script type="importmap">
{
    "imports": {
        "@antonydevtech/jquery-spa-core": "./framework/jquery-spa-core/start.js",
        "@antonydevtech/jquery-spa-core/": "./framework/jquery-spa-core/",
        "@antonydevtech/dev-logger": "./framework/dev-logger/index.js"
    }
}
</script>
```

`@antonydevtech/dev-logger` también tiene que estar servido; su paquete publica `src/` y `types/`.

## 3. Arrancar

```js
import { start } from '@antonydevtech/jquery-spa-core';
import { spa } from './config/spa.js';

start({
    isJQueryModule: true,
    initSpa: () => spa(),
});
```

- **`initSpa`** *(obligatorio, función)* — tu callback de arranque. Si falta, `start()` lanza `@antonydevtech/jquery-spa-core: start() requiere options.initSpa (función)`.
- **`isJQueryModule`** *(opcional, `true`)* — `true` carga jQuery como módulo ESM; `false` usa la vía clásica con fallback CDN → local.

`initSpa` recibe el control una vez que jQuery está disponible y el plugin registrado como `$.fn.spaWithMethodLoadFromJQuery`. Ahí se instancia la SPA sobre tu contenedor raíz:

```js
$('#layout').spaWithMethodLoadFromJQuery({
    routeManifest,
    routeModulesBase: `${base}/app/routes`,
    base,
    draggable: false,
});
```

## Opciones del plugin

| Opción | Tipo | Por defecto | Qué hace |
|---|---|---|---|
| `routeManifest` | `RouteManifestEntry[]` | `[]` | Manifiesto de rutas: `{ id, path, file }` |
| `routeModulesBase` | `string` | `''` | Base desde la que se importan los módulos de ruta |
| `base` | `string` | `''` | Prefijo público del sitio, sin `/` final |
| `draggable` | `boolean` | `false` | Carga el widget `draggable` de jQuery UI |
| `libLoader` | `((name: string) => Promise<void>) \| null` | `null` | Loader de widgets bajo demanda: `tooltip`, `draggable`, `sortable`, `resizable`, `dialog`, `datepicker` |
| `pathThemes` | `string` | derivado del paquete | Carpeta de temas de jQuery UI; se lee como `${pathThemes}/${tema}/jquery-ui.min.css` |

`pathThemes` por defecto apunta a los temas que vienen en el paquete (`src/libs/jquery/ui/themes`), derivados de la ubicación del propio módulo.

## Tipos públicos (TypeScript)

El paquete publica sus tipos en `types/jquery-spa-core-package.d.ts` (campos `types` y `exports` del `package.json`), así que el proyecto consumidor no necesita copiar declaraciones ni mantener un `types/globals.d.ts`:

- `SpaPluginOptions` — opciones de `spaWithMethodLoadFromJQuery()` (las seis de la tabla anterior, todas opcionales).
- `RouteManifestEntry` — entrada del manifiesto de rutas: `{ id, path, file }`.
- `JquerySpaCoreStartOptions` y `start()` — arranque del core.
- Augmentación global de `JQuery` (`jQuery.fn`): `spaWithMethodLoadFromJQuery(options: SpaPluginOptions): JQuery`, encadenable con el resto de jQuery.
- Augmentación global de `Window`: `$` y `jQuery` (`JQueryStatic`) y `__spaFirstRouteLoaded?: boolean`.

`@types/jquery@^4.0.0` viaja en `dependencies` como dependencia **solo de tipos** (no agrega código de runtime): con `checkJs` + `strict` el consumidor usa `$`, `jQuery`, `window.$` y `window.jQuery` sin declararlos a mano.

```js
import { start } from '@antonydevtech/jquery-spa-core';

const base = '/mi-sitio';

/** @type {import('@antonydevtech/jquery-spa-core').SpaPluginOptions} */
const options = {
    routeManifest: [{ id: 'home', path: '/', file: 'route-home' }],
    routeModulesBase: `${base}/app/routes`,
    base,
};

start({
    isJQueryModule: true,
    initSpa: () => $('#layout').spaWithMethodLoadFromJQuery(options),
});
```

Si el consumidor agrega `@types/jquery` a sus propias dependencias, conviene alinear la versión a `^4.0.0` para no dejar dos copias con globales duplicados. El tarball publica el rango resuelto (`^4.0.0`), no el protocolo `catalog:` del monorepo.

## Rutas internas

El paquete sólo declara `.` y `./start.js` en `exports`. Para **Node o un bundler** eso significa que `@antonydevtech/jquery-spa-core/src/...` falla con `ERR_PACKAGE_PATH_NOT_EXPORTED`: no importes rutas internas por especificador, porque `start()` ya alcanza todo lo que necesita por rutas relativas.

En el navegador la historia es distinta y es la razón por la que el import map lleva **dos** entradas: la exacta resuelve el paquete, y la de prefijo (con `/` final) expone el directorio copiado, así que un import como `@antonydevtech/jquery-spa-core/libs/jquery-module/loader/load-jquery-ui-by-import.js` se resuelve contra los archivos servidos y no pasa por `exports`. Sin la entrada de prefijo, esa ruta no resuelve.

## Tamaño

El tarball ocupa unos **790 KB** (unos 4,3 MB una vez descomprimido) porque incluye el árbol de vendors (jQuery, jQuery UI y sus 25 temas). Es el costo de una generación autocontenida: la generación **v7** prevé quitar el vendor y declarar `jquery` y `jquery-ui` como peers.

## Licencia

ISC. Ver `LICENSE`.
