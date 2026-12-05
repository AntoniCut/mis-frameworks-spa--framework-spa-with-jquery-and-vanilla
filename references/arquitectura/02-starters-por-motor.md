# Starters por motor: jQuery y vanilla

> **Estado:** Propuesta
> **Fecha:** 2026-12-05
> **Objetivo:** Definir dos proyectos consumidores, uno por motor, que usen los paquetes publicados en NPM y compartan los paquetes comunes sin incluir `packages/`.

## Idea principal

El monorepo sigue siendo la fábrica: ahí se desarrollan los paquetes y se mantiene el demo completo con los dos motores.

Los consumidores son dos proyectos separados:

- **Starter jQuery:** usa `@antonydevtech/jquery-spa-core`, `jquery` y `jquery-ui`.
- **Starter vanilla:** usa `@antonydevtech/vanilla-spa-core`.

Los dos comparten:

- `@antonydevtech/spa-server` para desarrollo y preview.
- `@antonydevtech/spa-build` para el build de Gulp.
- `@antonydevtech/spa-loading-effect` para el loader inicial.

Cada starter instala solo el motor que usa. El build ya copia únicamente el motor seleccionado mediante `SPA_ENGINE`, así que no hace falta instalar el otro.

## Estructura propuesta

```text
framework-spa-with-jquery-and-vanilla/   # monorepo: packages + demo completa
  packages/
  src/
  api/

starter-jquery/                          # consumidor NPM, solo jQuery
starter-vanilla/                         # consumidor NPM, solo vanilla
```

Dos formas de ubicarlos:

1. **Repos separados.** Es la prueba más real: cada starter tiene su `package.json`, su lockfile y no sabe que existe el monorepo.
2. **Dentro de este repo, en `templates/`**, pero excluidos del workspace:

```yaml
packages:
  - api
  - packages/*
  - '!templates/**'
```

Así cada template puede tener su propio `pnpm install` y su lockfile, sin que pnpm lo enlace a `packages/`.

## Paquetes por starter

### jQuery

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
    "dotenv": "^16.4.7",
    "gulp": "^5.0.1"
  }
}
```

### Vanilla

```json
{
  "private": true,
  "type": "module",
  "dependencies": {
    "@antonydevtech/spa-loading-effect": "^0.1.0",
    "@antonydevtech/vanilla-spa-core": "^0.1.0"
  },
  "devDependencies": {
    "@antonydevtech/spa-build": "^0.1.0",
    "@antonydevtech/spa-server": "^0.1.0",
    "dotenv": "^16.4.7",
    "gulp": "^5.0.1"
  }
}
```

## Contenido del starter

- `src/`, `index.html`, `spa.config.js`, `.env.example` y `package.json`.
- Sin `packages/`.
- Sin `api/`.
- Sin `src/services/php` ni `src/services/mysql` si es frontend-only.
- Sin Docker, MySQL ni variables `MYSQL_*`.

`SPA_ENGINE` en `.env` define el motor:

```dotenv
SPA_ENGINE=jquery
```

o:

```dotenv
SPA_ENGINE=vanilla
```

`spa.config.js` debe configurar solo el motor elegido. No hace falta mantener las rutas del otro motor si el paquete no está instalado.

## Build y servidor

El build actual ya elige el motor:

- `copyEngineFramework` usa `copyFrameworkJquerySpaCore` o `copyFrameworkVanillaSpaCore` según `paths.engine.name`.
- `copyEngine` copia la carpeta `src/engines/<motor>`.
- `copyFrameworkSpaLoadingEffect` es común a los dos.

Pero hay dos dependencias que todavía hay que resolver:

1. **Resolución desde `node_modules`:** `spa-build` y `spa-server` tienen rutas a `packages/...`. Hasta que resuelvan los paquetes instalados, los starters no pueden vivir sin `packages/`.
2. **API opcional en el dev-server:** `spa-server` importa `api/src/mysql-query.js` y `api/src/tasks-router.js` al arrancar. Si el starter no tiene `api/`, el dev-server falla. Para un starter frontend-only hay que detectar la ausencia de `api/` o agregar un flag para no montar `/api`.

Estos dos puntos pertenecen a SPEC 12/13, no al starter.

## Flujo de prueba

1. Publicar los paquetes con las versiones que consume el starter.
2. Crear el proyecto consumidor con su `package.json`, sin `packages/`.
3. `pnpm install`.
4. `pnpm dev`, navegar las rutas y verificar que el motor elegido carga.
5. `pnpm build` y `pnpm preview`.
6. Repetir con el otro motor en su propio proyecto.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| El starter sigue apuntando a `packages/` | Resolver desde `node_modules` y probar en un directorio temporal. |
| El dev-server falla sin `api/` | Hacer opcional el montaje de `/api` o incluir un stub. |
| El starter jQuery no instala `jquery-ui` | Declararlo como peer dependency o documentarlo. |
| Versiones desincronizadas entre starters | Publicar los paquetes juntos y usar el mismo rango. |
| Duplicar `src/` y `spa.config.js` en dos proyectos | Mantener una base común o generar los starters desde una plantilla. |
| `sharp` bloqueado por pnpm 10+ | Configurar `onlyBuiltDependencies` en el starter. |

## Plan propuesto

- **SPEC 12:** publicación NPM y resolución de paquetes desde `node_modules`.
- **SPEC 13:** starters jQuery y vanilla, con `SPA_ENGINE` fijo, sin `packages/` ni backend.

La decisión de si los starters viven en repos separados o en `templates/` queda para SPEC 13. Para probar la experiencia real del desarrollador, repos separados es la opción más honesta.

## Referencias

- `references/arquitectura/01-publicacion-npm-y-starter.md`.
- `package.json` raíz (`workspace:*`).
- `spa.config.js` (`framework.jquerySpaCore`, `framework.vanillaSpaCore`).
- `packages/spa-build/src/create-gulp-tasks.js` (`copyEngineFramework`, `build`).
- `packages/spa-build/src/build-paths.js`.
- `packages/spa-server/src/dev-server.js` (`loadProjectApiRouters`).
- `src/engines/jquery/main.js` y `src/engines/vanilla/main.js`.
- `index.html` (import map por motor).
