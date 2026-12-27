# Publicación NPM y starter del framework SPA

> **Estado:** Propuesta — parcialmente ejecutada
> **Fecha:** 2026-12-05
> **Actualizado:** 2026-12-26
> **Objetivo:** Separar el desarrollo de los paquetes de su consumo, para que un starter pueda usar `@antonydevtech/*` desde NPM sin incluir `packages/` ni tocar el código de los paquetes.

## Idea principal

Hay dos roles distintos y no conviene mezclarlos:

- **Monorepo del framework (este repo):** contiene `packages/`, se desarrollan y prueban los paquetes, y se publican en NPM. Usa `workspace:*` para enlazar los paquetes locales.
- **Starter del desarrollador:** es lo que se clona para hacer un sitio. Contiene `src/`, `index.html`, `spa.config.js` y un `package.json` que depende de las versiones publicadas. **No contiene `packages/`**. El desarrollador instala con `pnpm install` y no toca los paquetes.

Si se clona este mismo repo, los paquetes siguen siendo código local y se pueden editar. NPM no cambia eso: para que estén abstraídos hace falta un starter separado, o una carpeta `templates/` generada desde este repo.

## Deltas al 2026-12-26

Las specs de publicación (17, 19, 20, 21, 22 y 23) dejaron cada paquete listo para npm con su tarball verificado y su `LICENSE`, `README.md` y `CHANGELOG.md`; el publish real lo corrió el dueño (los seis paquetes están publicados: `spa-server@0.1.0` el 2026-12-20, `spa-server@0.1.1` el 2026-12-27 con bins públicos (SPEC 26) y `spa-build@0.1.0` el 2026-12-26). El snapshot de "Estado actual" de abajo es el de 2026-12-05 y se conserva como historia.

- `@antonydevtech/dev-logger` → `0.1.1` (SPEC 17).
- `@antonydevtech/jquery-spa-core` → `0.1.0` (SPEC 19).
- `@antonydevtech/vanilla-spa-core` → `0.1.0` (SPEC 20).
- `@antonydevtech/spa-loading-effect` → `0.1.0` (SPEC 21).
- `@antonydevtech/spa-server` → `0.1.0` (SPEC 22): metadata, `LICENSE`, `README.md`, `CHANGELOG.md`, tarball de 13 archivos verificado y `catalog:`/`workspace:*` reescritos a versión en el tarball. Los stop scripts ya no dependen de la ruta del monorepo: identifican el proceso por ruta exacta del script resuelta contra `projectRoot` (`packages/spa-server/src/<script>.js` o `node_modules/@antonydevtech/spa-server/src/<script>.js`) y no tocan procesos señuelo. Publicado en npm el 2026-12-20 (tag `spa-server@0.1.0`, GitHub Release).
- `@antonydevtech/spa-server` → `0.1.1` (SPEC 26): bins públicos `spa-server-dev`, `spa-server-stop-dev`, `spa-server-preview` y `spa-server-stop-preview`, shebang y permiso de ejecución en los cuatro entrypoints; los stop scripts reconocen los bins y el `realpath` de pnpm manteniendo las rutas antiguas, `cwd === projectRoot` y el rechazo de procesos ajenos y `-e`/`--eval`. Tarball de 13 archivos verificado. Publicado en npm el 2026-12-27 (tag `spa-server@0.1.1` sobre `0f3f390`, GitHub Release; PR #47).
- `@antonydevtech/spa-build` → `0.1.0` (SPEC 23): metadata, `LICENSE`, `README.md`, `CHANGELOG.md`, logging con `dev-logger` `0.1.0` (scopes `spa-build/create-gulp-tasks` y `spa-build/generate-markdown-shiki`), tarball de 15 archivos verificado (dos `workspace:*` y once `catalog:` reescritos), dry-run e instalación fuera del repo con el pipeline real (`registerGulp` + `generateMarkdownShiki` + `build` en vanilla). Publicado en npm el 2026-12-26 (tag `spa-build@0.1.0` sobre `f3b64cb`, GitHub Release).
- Quedan pendientes: migrar los consumidores del repo a la ruta instalada (`import.meta.resolve`, `bin`/exports; `spa-server` `0.1.1` ya publica sus bins públicos en SPEC 26), el starter y el pipeline de estilos/scripts configurable (SPEC 24 → `0.2.0`). Los defaults de `build-paths.js` siguen apuntando a `packages/...`: un proyecto instalado desde npm declara `siteBase.packageFile` y `framework.*` en su `spa.config.js` (documentado en el README del paquete).

## Estado actual

Los cinco paquetes de `packages/` todavía no están listos para publicarse:

- Todos tienen `"private": true` y `"version": "0.0.0"`.
- No tienen `files`, `publishConfig`, `repository`, `license`, `README` ni una descripción pensada para NPM.
- El build y los scripts del proyecto apuntan a rutas locales de `packages/`:
  - `package.json`: `packages/spa-server/src/dev-server.js`, `packages/spa-build/src/generate-markdown-shiki.js`, etc.
  - `spa.config.js`: `packages/spa-server/src/site-base.js`, `packages/jquery-spa-core/src`, `packages/vanilla-spa-core/src`, `packages/spa-loading-effect/src`.
  - `packages/spa-build/src/build-paths.js`: defaults a `packages/...`.
  - `packages/spa-server/src/stop-dev-server.js` y `stop-preview-server.js`: identifican el proceso por la ruta `packages/spa-server/src/...`.
  - `spa.config.js` importa tipos desde `./packages/spa-build/types/...`.

Publicar solo no alcanza: un starter sin `packages/` rompería el build, los scripts y el apagado de servidores hasta que los paquetes resuelvan sus dependencias desde `node_modules`.

## Paquetes que se publican

| Paquete | Rol | Tipo de dependencia |
|---|---|---|
| `@antonydevtech/spa-server` | Servidor de desarrollo y preview | `devDependency` |
| `@antonydevtech/spa-build` | Pipeline de Gulp y build | `devDependency` |
| `@antonydevtech/jquery-spa-core` | Motor SPA jQuery | `dependency` |
| `@antonydevtech/vanilla-spa-core` | Motor SPA vanilla | `dependency` |
| `@antonydevtech/spa-loading-effect` | Loader inicial | `dependency` |

`api/` (`jquery-and-vanilla-node-api`) es código de demo, no framework. No se publica. Los servicios PHP, MySQL, Docker y `infra/` también son específicos del demo completo.

## Cambios necesarios antes de publicar

### Metadatos de cada paquete

- Quitar `"private": true` solo en los paquetes que se publican.
- Definir una versión inicial, por ejemplo `0.1.0`.
- Agregar `"publishConfig": { "access": "public" }` porque el scope es `@antonydevtech`.
- Agregar `files: ["src"]` y, cuando corresponda, `types`.
- Completar `description`, `license`, `repository`, `homepage`, `bugs` y `keywords`.
- Agregar `README.md` y `LICENSE` a cada paquete.

El `package.json` raíz debería llevar `"private": true` para evitar publicar el demo por accidente.

### Resolución desde `node_modules`

`spa-build` tiene que resolver los paquetes instalados, no las carpetas locales:

- `build-paths.js` debería usar `import.meta.resolve` o `createRequire` para encontrar `@antonydevtech/spa-server`, los motores y `spa-loading-effect`.
- `spa.config.js` del starter no debería contener rutas a `packages/`.
- El type import debe pasar de `./packages/spa-build/types/...` a `@antonydevtech/spa-build/types/...`, y el paquete debe exportar esos tipos.
- Los scripts de `package.json` del starter deben llamar a exports o `bin` de los paquetes, no a `packages/...`.

### Servidores y procesos

`stop-dev-server.js` y `stop-preview-server.js` no pueden depender de la ruta `packages/spa-server/src/...`. Necesitan reconocer el proceso por el `cwd` del proyecto, por un marcador en la línea de comandos o por la ruta resuelta del paquete instalado.

### Dependencias del motor jQuery

El starter que use jQuery necesita `jquery` y `jquery-ui` instalados, porque `spa-build` copia los widgets de jQuery UI desde `node_modules/jquery-ui`. Conviene declararlos como `peerDependencies` del motor o documentarlos en el starter.

### Publicación

- Verificar con `pnpm pack` que `workspace:*` y `catalog:` se reescriban a versiones reales dentro del tarball. Si `catalog:` queda literal, el paquete publicado no se puede instalar.
- Publicar en orden topológico: `spa-server`, los motores y el loader, y al final `spa-build` (depende de `spa-server`).
- Usar `pnpm publish -r --access public` o Changesets para versionar y publicar.
- Probar los tarballs en un proyecto temporal antes de publicar.
- Definir si se usa un token de NPM en CI o publicación manual con 2FA.

## Qué debe tener el starter

- `src/`, `index.html`, `spa.config.js`, `.env.example` y `package.json`.
- Sin `packages/`, sin `api/`, sin `src/services/php` ni `src/services/mysql` si es frontend-only.
- `package.json` con versiones publicadas, por ejemplo:

```json
{
  "private": true,
  "type": "module",
  "dependencies": {
    "@antonydevtech/jquery-spa-core": "^0.1.0",
    "@antonydevtech/spa-loading-effect": "^0.1.0",
    "jquery": "^4.0.0",
    "jquery-ui": "^1.14.2"
  },
  "devDependencies": {
    "@antonydevtech/spa-build": "^0.1.0",
    "@antonydevtech/spa-server": "^0.1.0",
    "@antonydevtech/vanilla-spa-core": "^0.1.0",
    "dotenv": "^16.4.7",
    "gulp": "^5.0.1"
  }
}
```

- `spa.config.js` sin rutas a `packages/`.
- `index.html` conserva el import map con los nombres `@antonydevtech/*`; el build copia los paquetes a `app/framework/`.
- `pnpm dev`, `pnpm build` y `pnpm preview` funcionando solo con lo instalado.

## Backend opcional

Los paquetes publicados son frontend/build. El backend (`api/`, PHP, MySQL, Docker) es código del demo, no del framework.

Por eso el starter puede ser **frontend-only por defecto**:

- Se omiten las rutas `demos/backend/*` y los enlaces del navbar/footer/home.
- No se copian `src/services/php` ni `src/services/mysql`.
- No se necesita Docker, MySQL, PHP ni el API Node.

El demo completo con backend queda en este repo, que sigue siendo el lugar donde se prueban todos los paquetes y las integraciones.

## Plan propuesto

- **SPEC 12 — Publicación NPM:** metadatos, `files`, `bin`/exports, resolución desde `node_modules`, `pnpm pack`, orden de publicación y prueba en un consumidor temporal.
- **SPEC 13 — Starter frontend-only:** proyecto que consume los paquetes publicados, sin `packages/` ni backend, con `pnpm dev`, `pnpm build` y `pnpm preview`.

Decisión abierta: si el starter vive en una carpeta `templates/` de este repo o en un repositorio separado. Para el flujo de clonado, un repositorio separado es más claro; para mantenerlo sincronizado, `templates/` es más cómodo.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| `catalog:` o `workspace:*` quedan literales en el tarball | Verificar con `pnpm pack` antes de publicar. |
| El starter sigue dependiendo de rutas `packages/` | Resolver desde `node_modules` y probar en un directorio temporal. |
| Los `stop-*-server.js` no encuentran el proceso instalado | Identificar por `cwd` o por marcador, no por ruta fija. |
| Publicar el demo o `api/` por accidente | `private: true` en raíz y en `api/`; publicar solo los cinco paquetes. |
| Versiones desincronizadas entre paquetes | Changesets o versionado alineado al principio. |
| El starter jQuery no instala `jquery-ui` | Peer dependencies o documentación explícita. |
| El paquete `spa-build` es pesado (`sharp`, `sass`, `gulp`, `shiki`) | Es una devDependency; el starter lo instala solo para build. |

## Referencias

- `package.json` (scripts y dependencias `workspace:*`).
- `spa.config.js` (rutas a `packages/`).
- `packages/spa-build/src/build-paths.js`.
- `packages/spa-server/src/stop-dev-server.js`.
- `packages/spa-server/src/stop-preview-server.js`.
- `packages/*/package.json` (metadatos actuales).
- `index.html` (import map de `@antonydevtech/*`).
- `specs/11-nueva-base-de-datos.md` (ejemplo de spec y cierre ODD).
