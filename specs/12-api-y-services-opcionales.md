# SPEC 12 — API y services opcionales

> **Estado:** Implementada
> **Depende de:** SPEC 02 (`specs/02-spa-server.md`), SPEC 03 (`specs/03-spa-build.md`), SPEC 10 (`specs/10-jquery-and-vanilla-node-api.md`)
> **Referencia:** `references/plan/12-api-y-services-opcionales.md`
> **Fecha:** 2026-12-06
> **Objetivo:** Hacer que la API Node y los services PHP/MySQL sean opcionales por proyecto, sin que `spa-server` conozca los módulos del demo ni rompa un starter frontend-only.

## Por qué existe

`packages/spa-server/src/dev-server.js` importa al arrancar `api/src/mysql-query.js` y `api/src/tasks-router.js`. Eso ata el paquete publicado al demo: un proyecto sin `api/` no puede levantar `pnpm dev`, aunque no use backend. Los services ya son opcionales de hecho (`createCopyTask` omite `src/services` ausente y el handler PHP solo actúa sobre archivos existentes), pero falta un contrato explícito y documentado para la API.

## Alcance

**Entra:**

- Definir `api/src/app.js` con `createApp()` como entrypoint opcional del proyecto.
- `spa-server` monta esa app en `{SITE_BASE}/api` solo si el archivo existe.
- Sin `api/src/app.js`: el dev-server arranca y no monta `/api`.
- Con `api/src/app.js` inválido: error claro al arrancar.
- Tests del loader con `node:test` y script de test del paquete.
- Documentar que `src/services/` es opcional y que el starter frontend-only no necesita `api/`, PHP, MySQL ni `MYSQL_*`.

**Fuera de alcance:**

- Editar `references/arquitectura/` o `references/plan/workspace-fabrica-y-apps.md`.
- Publicar los paquetes en npm o generar los starters.
- Agregar `api: false` o un entrypoint configurable en `spa.config.js`.
- Montar la API en `pnpm preview`.
- Cambiar el contrato de endpoints, los routers o `api/src/app.js`.
- Cambiar `src/services/` o el pipeline de copia.

## Modelo de datos

No hay estructuras nuevas. El contrato del proyecto queda:

```text
api/src/app.js  →  export const createApp = () => import('express').Express
```

- `createApp()` devuelve una app Express con sus routers ya montados.
- El dev-server la monta bajo `{SITE_BASE}/api`.
- El archivo es opcional; su ausencia significa "proyecto sin API".
- `api/src/server.js` sigue usando el mismo `createApp()` para producción.

## Plan de implementación

1. Crear la rama `feat/opcionalidad-api-services`, esta spec, el ODD y el plan.
2. Extraer el loader a `packages/spa-server/src/project-api.js` y montar la app condicionalmente en `dev-server.js`.
3. Agregar `packages/spa-server/test/project-api.test.js` y los scripts de test.
4. Actualizar `AGENTS.md` y `README.md`.
5. Verificar con `pnpm dev`, un proyecto temporal sin `api/`, `pnpm test` y `pnpm build`.

## Criterios de aceptación

- [x] `dev-server.js` no importa `api/src/mysql-query.js` ni `api/src/tasks-router.js`.
- [x] Con `api/src/app.js`, `pnpm dev` monta la API en `{SITE_BASE}/api`; `GET /api/health` y `GET /api/tasks` responden.
- [x] Sin `api/src/app.js`, el dev-server arranca, sirve la SPA y no monta `/api`.
- [x] Con `api/src/app.js` sin `createApp()`, el arranque falla con un mensaje que nombra el archivo y el contrato.
- [x] `pnpm test` pasa con los tests del API y del loader.
- [x] `pnpm build` sigue funcionando; `app/services/` solo existe si existe `src/services/`.
- [x] `pnpm preview` sigue sin montar `/api`.
- [x] `AGENTS.md` y `README.md` describen la API y los services como opcionales.
- [x] No se modifican `references/arquitectura/` ni `api/src/app.js`.

## Verificación observada

- `pnpm test` → API 11/11 y `spa-server` 4/4 (15/15).
- `pnpm build` sin `src/services` → OK; `app/services` y `dist/app/services` no se generan.
- `pnpm build` con `src/services` → OK; `app/services` y `dist/app/services` se generan.
- `pnpm preview` → home 200 `text/html`; `GET /api/health` responde 200 `text/html` con la SPA, no la API.
- `pnpm dev` con `api/src/app.js` (puerto 9991) → `GET /api/health` y `GET /api/tasks` responden 200.
- Dev-server sin `api/src/app.js` → arranca y no monta `/api`.
- `api/src/app.js` sin `createApp()` → el arranque falla con `api/src/app.js debe exportar createApp().`
- `git diff --check` sin errores.

## Decisiones

- **Sí:** reutilizar `api/src/app.js` con `createApp()` como entrypoint. Ya existe, producción lo usa y evita duplicar la composición.
- **Sí:** montar la app completa en dev. Dev y producción comparten routers y manejo de errores; hoy no hay middleware de producción que no corresponda a dev.
- **Sí:** convención por presencia de archivo. El tipo de proyecto se refleja en si tiene o no `api/`; no hace falta configuración.
- **Sí:** fallar ruidosamente si el archivo existe y está roto. Ocultar el error haría que un proyecto con API parezca frontend-only.
- **Sí:** tests con `node:test`, sin dependencias nuevas.
- **No:** `api: false` o entrypoint configurable en `spa.config.js` por ahora. Se puede agregar después sin romper el contrato.
- **No:** cambiar `api/src/app.js`, los routers o el contrato de endpoints.
- **No:** tocar `references/arquitectura` en esta spec; la actualización va en un commit posterior.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| La app de producción incluye middleware que dev hereda | Hoy solo tiene routers y manejo de errores; verificar health, tasks y JSON inválido. |
| `api/src/app.js` roto rompe `pnpm dev` | Falla con mensaje claro y `cause`; es preferible a ocultar el error. |
| Starter full sin `express`/`mysql2` | Documentar que `api/` trae sus dependencias. |
| Un proyecto tiene `api/` pero no quiere montarla | Fuera de alcance; `api: false` queda como extensión futura. |
| Numeración de specs | Esta toma el 12; las propuestas de NPM y starters pasan a 13/14 al actualizar `references/arquitectura`. |
