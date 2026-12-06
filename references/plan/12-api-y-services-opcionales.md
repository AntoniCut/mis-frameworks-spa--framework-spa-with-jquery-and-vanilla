# Plan — API y services opcionales

## Contexto

- `packages/spa-server/src/dev-server.js` importa al arrancar `api/src/mysql-query.js` y `api/src/tasks-router.js`. Un proyecto sin `api/` no puede levantar `pnpm dev`.
- Los services ya son opcionales de hecho: `createCopyTask` omite `src/services` si la carpeta no existe (`create-gulp-tasks.js:334-337`) y el handler PHP solo actúa sobre archivos `.php` existentes (`dev-server.js:311-321`).
- La API de producción es un proceso aparte (`api/src/server.js`, puerto 3300) y no depende del dev-server.
- El único acople duro está en `dev-server.js:556`.

## Decisión

Contrato único: **`api/src/app.js` exportando `createApp()`**.

- Si existe → el dev-server lo importa y monta la app en `{SITE_BASE}/api`.
- Si no existe → el dev-server arranca sin `/api` y lo informa en consola.
- Si existe y está roto o no exporta `createApp` → falla con un mensaje claro.
- El framework no nombra `mysql-query` ni `tasks-router`.
- Se reutiliza la app de producción; no hay composición duplicada.

Diferido: `spa.config.js` → `api: false` o entrypoint alternativo. No hace falta para el caso starter.

## Archivos

| Archivo | Cambio |
|---|---|
| `specs/12-api-y-services-opcionales.md` | Nuevo |
| `references/plan/12-api-y-services-opcionales.md` | Nuevo |
| `odd/tasks/12-api-y-services-opcionales.md` | Nuevo |
| `packages/spa-server/src/project-api.js` | Nuevo loader del entrypoint opcional |
| `packages/spa-server/src/dev-server.js` | Montaje condicional de la app |
| `packages/spa-server/test/project-api.test.js` | Nuevo |
| `packages/spa-server/package.json` | Script de test |
| `package.json` | `pnpm test` incluye `spa-server` |
| `AGENTS.md`, `README.md` | Documentar API y services opcionales |

## Pasos

1. **Checkpoint 1 — artefactos:** rama `feat/opcionalidad-api-services`, spec 12, ODD y este plan.
2. **Checkpoint 2 — framework:** `project-api.js` con `loadProjectApiApp(projectRoot)`; `dev-server.js` monta condicionalmente; logs de montaje.
3. **Checkpoint 3 — tests y docs:** tests del loader, scripts de test, `AGENTS.md` y `README.md`.
4. **Verificación final:** `pnpm dev`, proyecto temporal sin `api/`, `pnpm test`, `pnpm build` y `pnpm preview`.
5. **Cierre:** evidencia en la spec y el ODD; commits del usuario.

## Verificación

Monorepo con `api/`:

```bash
pnpm dev
curl -s http://localhost:9876/framework-spa-with-jquery-and-vanilla/api/health
curl -s http://localhost:9876/framework-spa-with-jquery-and-vanilla/api/tasks
```

Proyecto temporal sin `api/`:

```bash
mkdir -p /tmp/opencode/api-opcional-check
# index.html, spa.config.js y .env mínimos; sin api/
cd /tmp/opencode/api-opcional-check
node /ruta/al/repo/packages/spa-server/src/dev-server.js
```

Debe arrancar, servir la SPA y no montar `/api`.

Contrato roto:

```bash
# api/src/app.js sin createApp()
pnpm dev
# Debe fallar nombrando api/src/app.js y createApp()
```

Checks generales:

```bash
pnpm test
pnpm build
git diff --check
```

## Commits propuestos

| # | Mensaje | Contenido |
|---|---|---|
| 1 | `docs(odd): add optional API and services spec` | Spec 12, ODD y plan |
| 2 | `feat(spa-server): make project API optional` | `project-api.js` y `dev-server.js` |
| 3 | `test(spa-server): cover optional project API loader` | Tests y scripts |
| 4 | `docs: document optional API and services` | `AGENTS.md` y `README.md` |

El agente no commitea: deja el diff y el mensaje para que el usuario revise y commitee.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| La app de producción incluye middleware que dev hereda | Hoy solo tiene routers y manejo de errores; verificar health, tasks y JSON inválido. |
| `api/src/app.js` roto rompe `pnpm dev` | Falla con mensaje claro y `cause`; no se oculta el error. |
| Starter full sin `express`/`mysql2` | Documentar que `api/` trae sus dependencias. |
| Mezclar cambios ajenos | Revisar `git status` y `git diff` antes de cada commit. |
