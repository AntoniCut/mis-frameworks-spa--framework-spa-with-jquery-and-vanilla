# @antonydevtech/vanilla-spa-core

Motor SPA vanilla: **`spaLoaderContentHtml()`** (generación **v6**) y `start()`. Carga vistas con `fetch()`, las parsea sobre un documento inerte (`DOMParser`), inyecta un `DocumentFragment` y navega con la History API. Sin jQuery, sin vendors y sin peers.

- Versión del paquete: **0.1.0**. Generación del motor: **v6**.
- Sin dependencias de runtime más allá de `@antonydevtech/dev-logger`.
- Pensado para navegador con **import maps** (o un bundler ESM). No requiere Node en el cliente.

## Instalación

```bash
npm install @antonydevtech/vanilla-spa-core
```

## Qué incluye

| Parte | Contenido |
|---|---|
| `start()` | Punto de entrada: si recibe `initSpa`, invoca tu callback; si no, inicializa el motor con las opciones |
| `spaLoaderContentHtml()` | Motor: resuelve el manifiesto, importa el módulo de ruta y pinta la vista |
| Carga de vistas | `fetch()` con `AbortSignal`, `DOMParser` sobre documento inerte y `DocumentFragment` con `document.importNode` |
| Historial | `pushState` sólo desde `click`, `replaceState` desde `init`; `popstate` nunca hace `pushState` |
| Eventos | `spa:route-loaded`, `spa:first-route-loaded` y `spa:route-load-error` |

## 1. Servir los archivos

El paquete son dos módulos: `src/start.js` y `src/plugins/spa-loader-content-html/v6/spa-loader-content-html.js`. Sólo tenés que dejar su `src/` en un directorio servido por tu web:

```bash
# ejemplo: public/framework/vanilla-spa-core/
cp -r node_modules/@antonydevtech/vanilla-spa-core/src \
      public/framework/vanilla-spa-core/
```

Su única dependencia es `@antonydevtech/dev-logger`, que también tiene que estar servido; su paquete publica `src/` y `types/`.

## 2. Declarar los import maps

Hacen falta dos especificadores: el paquete y su dependencia `@antonydevtech/dev-logger`. Van las dos formas, la exacta y la de prefijo:

```html
<script type="importmap">
{
    "imports": {
        "@antonydevtech/vanilla-spa-core": "./framework/vanilla-spa-core/start.js",
        "@antonydevtech/vanilla-spa-core/": "./framework/vanilla-spa-core/",
        "@antonydevtech/dev-logger": "./framework/dev-logger/index.js"
    }
}
</script>
```

## 3. Arrancar

Hay dos formas, según quién inicialice el motor.

**Con tu propio callback** (`initSpa`): `start()` llama al callback y no inicializa el motor.

```js
import { start } from '@antonydevtech/vanilla-spa-core';
import { spa } from './config/spa.js';

start({ initSpa: spa });
```

**Directa**, con las opciones del motor:

```js
import { start } from '@antonydevtech/vanilla-spa-core';

start({
    routeManifest,
    routeModulesBase: `${base}/app/routes`,
    base,
});
```

- **`initSpa`** *(opcional, función)* — callback de arranque del sitio. Si llega, `start()` lo invoca y no inicializa el motor.
- Si no llega `initSpa`, `start(options)` delega en `spaLoaderContentHtml(options)`.

El motor también se puede importar solo:

```js
import { spaLoaderContentHtml } from '@antonydevtech/vanilla-spa-core/spa-loader-content-html.js';

spaLoaderContentHtml({
    routeManifest,
    routeModulesBase: `${base}/app/routes`,
    base,
});
```

## Opciones del motor

| Opción | Tipo | Por defecto | Qué hace |
|---|---|---|---|
| `routeManifest` | `RouteManifest[]` | `[]` | Manifiesto de rutas: `{ id, path, file }` |
| `routeModulesBase` | `string` | `''` | Base de la que se importan los módulos de ruta: `${routeModulesBase}/${file}.js` |
| `base` | `string` | `''` | Prefijo público del sitio, sin `/` final; lo usa para normalizar paths y armar los pathname del historial |

## Manifiesto y módulo de ruta

Cada entrada del manifiesto es `{ id, path, file }`, con `file` sin extensión:

```js
export const routeManifest = [
    { id: 'home', path: 'home', file: 'route-home' },
    { id: '404NotFoundPage', path: '404', file: 'route-404' },
];
```

El motor importa `${routeModulesBase}/${file}.js` y toma el **primer export** (`Object.values(mod)[0]`) como ruta. Un módulo que falla al importar queda anotado y no se reintenta en las navegaciones siguientes.

Una ruta es un objeto con la forma de `Route` (ver `types/vanilla-spa-core-route.d.js`); el motor aplica cada campo si está presente:

| Campo | Tipo | Qué hace |
|---|---|---|
| `id` | `string` | Identificador de la ruta; es el que viaja en `history.state` y en los eventos |
| `path` | `string` | URL interna de la vista, relativa a `base` |
| `pageTitle` | `string` | Título de la pestaña (`document.title`) |
| `headerTitle` | `string` | Texto de `#layoutHeader #headerTitle` y `#layoutFooter #footerTitle` |
| `favicon` | `string` | Actualiza `<link rel="icon">` sin parpadeo, con cache-busting de sesión |
| `components` | `Record<string, string \| undefined>` | Mapa selector/id → URL de los componentes del layout |
| `pagesComponents` | `{ url, target }[]` | Fragmentos que se inyectan dentro de la página, en `target` |
| `MarkdownShikiHtml` | `{ fileName, fileExtension, urlInput, urlOutput, target }[]` | Bloques ya resaltados: descarga `${urlOutput}/${fileName}` y lo inyecta en `target` |
| `styles` | `{ href }[]` | Hojas de estilos de la ruta (`link[data-page-style="true"]`) |
| `scripts` | `{ src, type, isModule, exportFunctionName }[]` | Scripts de la ruta; se cargan en orden después de inyectar el DOM |
| `libs` | `unknown[]` | jQuery-only: el motor vanilla lo ignora |

### `components`

La clave es un selector CSS (`#layoutHeader`, `.clase`, `[data-x]`) o un id pelado (`layoutHeader`). El valor es la URL del HTML del componente:

- Si el valor es `undefined` (o falta), el contenedor **se oculta y se vacía**.
- Si el contenedor no existe en el DOM, se avisa por consola y se omite; por ejemplo, un navbar ausente no rompe la vista de la ruta.

### Navegación

- Los enlaces `a[data-id]` buscan la entrada en el manifiesto por `id`.
- Los enlaces `a[data-route]` importan la ruta directamente por ese archivo.
- Una ruta desconocida carga la ruta 404 del manifiesto: la que tiene `id: '404NotFoundPage'`, `path: '404'` / `'404-not-found'` o un `id` que contenga `404`. Si el manifiesto no declara 404, el motor registra el error y no rompe.
- Una navegación nueva **aborta** la anterior con `AbortController`; el `AbortError` propaga y no se pinta error.

### Errores de carga

El HTML se descarga con `fetch()` y se parsea sobre un documento inerte. Si el `<p>` de error entra al contenedor, la navegación **no rechaza**:

| Caso | Texto que se pinta |
|---|---|
| Respuesta HTTP no-ok | `HTTP <status> <statusText> — No se pudo cargar el contenido.` |
| Error de red | `Error de red: no se pudo conectar con <url>.` |

Las URLs relativas del HTML inyectado (`src`, `href`, `poster`, `srcset`) se reescriben resolviéndolas contra la URL de origen y quedándose con `pathname + search + hash`. Los `<script>` del HTML inyectado no se ejecutan al parsearlo.

### Eventos

Los tres se emiten sobre `document`:

| Evento | `detail` | Cuándo |
|---|---|---|
| `spa:route-loaded` | `{ route: { id, path } }` | La ruta terminó de renderizarse |
| `spa:first-route-loaded` | — | Una sola vez por sesión (`window.__spaFirstRouteLoaded`); también se emite si la primera ruta falló |
| `spa:route-load-error` | `{ id, path, source, message }` | La ruta no se pudo cargar; `source` es `'init'`, `'click'` o `'popstate'` |

## Rutas internas

El paquete declara cuatro entradas en `exports`: `.`, `./start.js`, `./spa-loader-content-html.js` y `./package.json`. Para **Node o un bundler** cualquier otra ruta interna, como `@antonydevtech/vanilla-spa-core/src/start.js`, falla con `ERR_PACKAGE_PATH_NOT_EXPORTED`: importá por los especificadores públicos, que ya alcanzan todo lo que el paquete necesita por rutas relativas.

En el navegador la razón por la que el import map lleva **dos** entradas es otra: la exacta resuelve el paquete, y la de prefijo (con `/` final) expone el directorio copiado para cualquier import resuelto contra los archivos servidos.

## Tamaño

No hay vendors ni assets: el tarball son los dos archivos de código, los tipos, este README y `LICENSE` (decenas de KB).

## Licencia

ISC. Ver `LICENSE`.
