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
- [ ] T2 — S1 — inline — `packages/spa-server/src/project-api.js` y montaje condicional en `dev-server.js`. Pendiente.
- [ ] T3 — S3 — inline — tests del loader, scripts de `spa-server` y raíz. Pendiente.
- [ ] T4 — S2, S4 — inline — `AGENTS.md` y `README.md`. Pendiente.
- [ ] T5 — S1-S4 — inline — verificación final: monorepo con API, proyecto temporal sin `api/`, contrato roto, `pnpm test`, `pnpm build`, `pnpm preview` y `git diff --check`. Pendiente.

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
