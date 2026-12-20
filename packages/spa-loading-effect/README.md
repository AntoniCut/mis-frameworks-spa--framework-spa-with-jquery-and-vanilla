# @antonydevtech/spa-loading-effect

Loader inicial de la SPA: un solo export ESM de navegador, **`effectLoadingPage()`**. Mantiene visible el `#loader` hasta que carga la primera ruta y después funde el layout y retira el loader.

- Versión del paquete: **0.1.0**.
- Sin dependencias de runtime más allá de `@antonydevtech/dev-logger`.
- Pensado para navegador con **import maps** (o un bundler ESM). No requiere Node en el cliente.

## Instalación

```bash
npm install @antonydevtech/spa-loading-effect
```

## Uso

```html
<div id="loader"></div>
<div id="layout"></div>

<script type="module">
    import { effectLoadingPage } from '@antonydevtech/spa-loading-effect';

    effectLoadingPage();
</script>
```

## Qué necesita en la página

| Nodo | Papel |
|---|---|
| `#loader` | Capa de carga que se ve primero; recibe `fade-out` y se quita del DOM cuando termina la transición |
| `#layout` | Contenedor principal; recibe `fade-in` en el siguiente `requestAnimationFrame` |

El efecto espera a que el documento esté listo y después aguarda la primera ruta:

- Si `window.__spaFirstRouteLoaded` ya es verdadero, no espera nada.
- Si no, escucha en `document` los eventos `spa:first-route-loaded` y `spa:route-load-error`, con un límite de **6000 ms**.
- Al agotarse el límite avisa con un `warn` y oculta el loader igual (fallback).
- Si falta `#loader` o `#layout`, registra un `error` y no toca el DOM.

## El CSS no viaja en el paquete

El JS agrega las clases `fade-out` (loader) y `fade-in` (layout); las reglas y la transición son del sitio que consume el paquete. En este repositorio viven en `src/scss/components/layout/_loader.scss` y `src/scss/components/layout/_layout.scss`.

## Eventos

| Evento | Quién lo emite | Efecto |
|---|---|---|
| `spa:first-route-loaded` | El motor SPA | Dispara el fundido |
| `spa:route-load-error` | El motor SPA | Registra el error y dispara el fundido |

## Tamaño

No hay vendors ni assets: el tarball son el módulo, los tipos, este README y `LICENSE` (menos de 10 KB).

## Licencia

ISC. Ver `LICENSE`.
