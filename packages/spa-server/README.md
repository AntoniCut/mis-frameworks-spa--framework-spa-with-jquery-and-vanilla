# @antonydevtech/spa-server

Runtime local de la SPA: el servidor de desarrollo, el de preview y los módulos que comparten con el build —`site-base.js`, `engine-shell.js` y el cierre por puerto.

- Versión del paquete: **0.1.0**.
- Requiere **Node >= 24** (ESM; la suite corre con `node --test`).
- Dependencias de runtime: `@antonydevtech/dev-logger`, `browser-sync`, `dotenv` y `express`.

## Instalación

```bash
npm install --save-dev @antonydevtech/spa-server
```

## Módulos

| Export | Qué hace |
|---|---|
| `@antonydevtech/spa-server/site-base.js` | Expone `base`: la base pública del sitio (`SITE_BASE` en Node, `<base href>` en el navegador), validada y sin `/` final |
| `@antonydevtech/spa-server/engine-shell.js` | `normalizeEngine()`, `resolveConfiguredEngine()` y `resolveEngineShell()`: motor `jquery` o `vanilla` y filtrado del shell `@engine:*` |
| `@antonydevtech/spa-server/dev-server.js` | Servidor de desarrollo con BrowserSync, live reload, PHP opcional y `api/src/app.js` opcional |
| `@antonydevtech/spa-server/preview-server.js` | Sirve `dist/` con fallback de la SPA; `--open` abre el navegador |
| `@antonydevtech/spa-server/stop-dev-server.js` | Detiene la instancia de desarrollo de este proyecto |
| `@antonydevtech/spa-server/stop-preview-server.js` | Detiene la instancia de preview de este proyecto |

Las entradas CLI se ejecutan con `node`:

```bash
node node_modules/@antonydevtech/spa-server/src/dev-server.js
node node_modules/@antonydevtech/spa-server/src/preview-server.js --open
node node_modules/@antonydevtech/spa-server/src/stop-dev-server.js
node node_modules/@antonydevtech/spa-server/src/stop-preview-server.js
```

## Variables de entorno

| Variable | Uso | Por defecto |
|---|---|---|
| `SITE_BASE` | Prefijo público del sitio; vacío o `/` para la raíz | obligatoria en Node: el módulo lanza si falta |
| `DEV_SERVER_PORT` | Puerto de partida del servidor de desarrollo | `9876` |
| `PREVIEW_SERVER_PORT` | Puerto de partida del preview | `8765` |
| `SPA_ENGINE` | Motor de la SPA (`jquery` o `vanilla`); gana sobre `spa.config.js` | el de `spa.config.js`, o `jquery` |

Si el puerto de partida está ocupado, el servidor prueba los 19 siguientes; los stop scripts usan el mismo rango. `site-base.js` lee `SITE_BASE` al importarse, así que el proyecto tiene que cargar `dotenv/config` antes.

## Qué espera del proyecto que lo consume

- `index.html` en la raíz y la carpeta `app/` con los assets del build: el dev server sirve la raíz del proyecto, observa `app/**/*` para el live reload y responde `index.html` filtrado por motor y con `%SITE_BASE%` resuelto.
- `spa.config.js` con `export default { engine: 'jquery' | 'vanilla' }`: el servidor de desarrollo lo importa siempre y `SPA_ENGINE`, si tiene valor, gana sobre ese campo.
- `dist/` con `index.html` para el preview; lo produce el build del proyecto.
- Opcional: `api/src/app.js` que exporte `createApp()` para montar la API en `{SITE_BASE}/api` (con `SITE_BASE` vacío, `/api`) en el dev server.
- Opcional: archivos `.php`, que se ejecutan con `php-cgi` si está instalado.

Los scripts de parada solo detienen el proceso que ejecuta el script del servidor **de este proyecto** —desde el monorepo (`packages/spa-server/src/...`) o desde el paquete instalado (`node_modules/@antonydevtech/spa-server/src/...`)— y cuyo `cwd` es el directorio del proyecto; usan `ss`, `ps` y `/proc` (Linux).

## Tipos

`types/spa-server-package.d.ts` declara los módulos para el `checkJs` de este repositorio. El `package.json` no lleva campo `"types"`: la primera versión entrega el JS.

## Licencia

ISC. Ver `LICENSE`.
