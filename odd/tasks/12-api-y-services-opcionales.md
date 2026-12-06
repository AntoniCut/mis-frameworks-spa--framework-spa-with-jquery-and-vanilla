# ODD — SPEC 12 API y services opcionales

Objetivo, alcance y criterios: `specs/12-api-y-services-opcionales.md` (fuente de verdad, no se copia aquí).
Rama: `feat/opcionalidad-api-services` (desde `main`). Entrega: commits del usuario, uno por checkpoint. Verificación: `pnpm test`, `pnpm dev`, proyecto temporal sin `api/`, `pnpm build` y `pnpm preview`.

## Specs

- S1 — `api/src/app.js` con `createApp()` es el entrypoint opcional. El dev-server lo monta en `{SITE_BASE}/api` solo si existe; sin archivo arranca sin API; con archivo inválido falla con mensaje claro. `spa-server` no nombra `mysql-query` ni `tasks-router`.
- S2 — `src/services/` sigue siendo opcional sin cambio de código: el build omite la carpeta ausente y el handler PHP solo actúa sobre archivos existentes. Se documenta.
- S3 — Tests del loader con `node:test`, script de test de `spa-server` y `pnpm test` raíz que corre API y servidor.
- S4 — `AGENTS.md` y `README.md` describen API y services como opcionales y qué necesita un starter full.
- S5 — No se toca `references/arquitectura/` ni `references/plan/workspace-fabrica-y-apps.md`; la actualización queda como follow-up posterior.

## Tasks

- [x] T1 — S1, S5 — inline — rama, spec, ODD y plan. Rama `feat/opcionalidad-api-services` desde `main` limpio. `specs/12-api-y-services-opcionales.md`, `odd/tasks/12-api-y-services-opcionales.md` y `references/plan/12-api-y-services-opcionales.md` creados. Sin commit; el usuario revisa.
- [x] T2 — S1 — inline — `packages/spa-server/src/project-api.js` y montaje condicional en `dev-server.js`. `loadProjectApiApp()` devuelve `null` sin `api/src/app.js`, la fábrica con `createApp` válido y falla con mensaje claro en contrato roto o import fallido. `dev-server.js` ya no nombra `mysql-query` ni `tasks-router`. Smoke: con API monta `/api` y `GET /api/health`/`/api/tasks` responden; proyecto temporal sin `api/` arranca, loguea "API del proyecto no montada" y `/api/health` devuelve la SPA; `api/src/app.js` sin `createApp()` corta el arranque con el mensaje del contrato. Sin commit; el usuario revisa.
- [x] T3 — S3 — inline — tests del loader, scripts de `spa-server` y raíz. `packages/spa-server/test/project-api.test.js` con 4 casos: sin archivo → `null`; con `createApp` → fábrica; sin `createApp` → contrato; import roto → causa. `packages/spa-server/package.json` usa `node --test` porque `node --test test/` no descubre el directorio en Node 24. `pnpm test` raíz corre API (11) y `spa-server` (4): 15/15. Sin commit; el usuario revisa.
- [x] T4 — S2, S4 — inline — `AGENTS.md` y `README.md`. Sección "API y services opcionales" en ambos: contrato `api/src/app.js`/`createApp()`, ausencia sin `/api`, fallo ruidoso, services opcional y diferencia starter full vs frontend-only. Se actualizaron las menciones al montaje directo de routers, el comando `pnpm test` y el árbol del README (`services/` y `api/` opcionales, specs 01..12). Sin commit; el usuario revisa.
- [x] T5 — S1-S4 — inline — verificación final: monorepo con API, proyecto temporal sin `api/`, contrato roto, `pnpm test`, `pnpm dev`, `pnpm build`, `pnpm preview` y `git diff --check`. `pnpm test` 15/15; `pnpm dev` en 9991 sirve `/api/health` y `/api/tasks` 200; `pnpm build` OK con y sin `src/services`, con `app/services`/`dist/app/services` presentes solo cuando la fuente existe; `pnpm preview` sirve la home y `/api/health` devuelve la SPA, no la API. Sin commit; el usuario revisa.

## Log

- L1 (2026-12-06, pedido original, verbatim):

```text
Antes de hacer nada acerca de lo que hay en references/arquitectura 
   tenemos que resolver el tema de la API y los services,
   porque estos pueden ser opcionales, segun el tipo de proyecto.
   No recuerdo bien si esto ya se habia comentado antes.
```

- L2 (2026-12-06, decisiones): se confirmó la Opción A, `api/src/app.js` → `createApp()` como entrypoint opcional. Los services no llevan cambio de código; solo verificación y documentación. Esta spec toma el número 12; las propuestas de NPM y starters de `references/arquitectura` pasan a 13/14 cuando se actualicen esos docs. El trabajo se detiene en cada checkpoint para que el usuario revise y commitee.
- L3 (2026-12-06, T1): rama `feat/opcionalidad-api-services` creada desde `main` limpio (`a0fead1`). Spec 12, ODD y plan escritos. Sin commit; el usuario revisa.
- L4 (2026-12-06, T2 verificado): `project-api.js` nuevo con `loadProjectApiApp()`; `dev-server.js` monta condicionalmente `createApp()` bajo `{SITE_BASE}/api` y ya no importa los módulos del demo. `node --check` OK. Smoke del loader: sin `api/src/app.js` → `null`; con `createApp` → función; sin `createApp` → `api/src/app.js debe exportar createApp().`; import roto → mensaje con `cause`. Smoke del servidor: con API, `GET /api/health` y `GET /api/tasks` responden por BrowserSync; sin `api/`, arranca, loguea "API del proyecto no montada" y `/api/health` devuelve la SPA; con `api/src/app.js` inválido, el arranque corta con el mensaje del contrato. `git diff --check` limpio. Sin commit; el usuario revisa.
- L5 (2026-12-06, tipos): se eliminaron los `any` implícitos de `project-api.js:46` (`apiAppModule`) y `dev-server.js:111` (`configModule`) con anotaciones `@type`. No quedan `let` sin tipo en los archivos tocados; los dos únicos `await import()` quedaron tipados. `node --check` y smoke del loader OK.
- L6 (2026-12-06, T3 verificado): `packages/spa-server/test/project-api.test.js` cubre los 4 casos del loader con `node:test` y directorios temporales en `os.tmpdir()`. Script `test` de `spa-server` con `node --test`; `node --test test/` no descubre el directorio en Node 24, por eso se usa la autodetección. `pnpm test` raíz encadena API y `spa-server`: 11 + 4 = 15/15. `git diff --check` limpio. Sin commit; el usuario revisa.
- L7 (2026-12-06, T4 verificado): `AGENTS.md` y `README.md` documentan API y services opcionales, el contrato `api/src/app.js`/`createApp()` y la diferencia starter full vs frontend-only. Se corrigieron las frases que decían que el dev-server montaba los routers directamente y el comando `pnpm test`. En el árbol del README, `services/` y `api/` quedan marcados como opcionales y la spec vigente es 12. `git diff --check` limpio. Sin commit; el usuario revisa.
- L8 (2026-12-06, T5 verificado): `pnpm test` 15/15 (API 11 + loader 4). `pnpm dev` en 9991 → `/api/health` y `/api/tasks` 200; el primer intento sin `DEV_SERVER_PORT` arrancó en 9876 y también montó la API, pero se repitió con puerto de prueba. `pnpm build` sin `src/services` → OK, sin `app/services` ni `dist/app/services`; con `src/services` → OK, ambos generados. `pnpm preview` en 9992 → home 200 `text/html`; `/api/health` 200 `text/html` (SPA), no la API. Se repitieron los smokes del dev-server: sin `api/` arranca sin `/api`, y con `createApp` inválido corta con el mensaje del contrato. `src/services` se restauró tras la prueba negativa. `git diff --check` limpio. Sin commit; el usuario revisa.
