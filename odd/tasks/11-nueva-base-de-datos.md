# ODD — SPEC 11 Base de datos propia en local y en el VPS

Objetivo, alcance y criterios: `specs/11-nueva-base-de-datos.md` (fuente de verdad, no se copia aquí).
Rama: `feat/nueva-base-de-datos` (desde `main`). Entrega: una PR, commits del usuario. Verificación: MySQL local, endpoints PHP y Node, `pnpm test`, `pnpm build` y provisión del VPS ejecutada por el usuario.

## Specs

- S1 — Crear la base `framework_spa_with_jquery_and_vanilla` y el usuario `framework_spa_user` en local y en el VPS, sin tocar la base ni el usuario legacy.
- S2 — Recrear el MySQL local con el contenedor `framework-spa-with-jquery-and-vanilla-mysql` y el volumen `framework-spa-with-jquery-and-vanilla_mysql_data`.
- S3 — Mantener la tabla `stacks` y su seed de siete filas, con una carga idempotente.
- S4 — Cambiar los defaults de PHP y Node y las plantillas de entorno a los nombres nuevos.
- S5 — Agregar un script idempotente de provisión para el VPS que no imprima secretos.
- S6 — Actualizar documentación, páginas visibles y Shiki; verificar local y dejar los comandos del VPS.

## Tasks

- [x] T1 — S1, S2, S3 — inline — rama, spec, ODD y plan. Rama `feat/nueva-base-de-datos` creada; `specs/11-nueva-base-de-datos.md`, `odd/tasks/11-nueva-base-de-datos.md` y `references/plan/11-nueva-base-de-datos.md` escritos.
- [x] T2 — S2, S3, S4 — inline — compose, seed, plantillas y defaults. `docker-compose.yml` parametrizado, contenedor y volumen nuevos; seed con `INSERT IGNORE`; plantillas y defaults de PHP/Node con los nombres nuevos.
- [x] T3 — S2 — inline — recrear el MySQL local. Respaldo en `/tmp/opencode/env-backup-2026-12-05/`: `.env`, `.env.production` y `jquery_mis_plugins_spa.sql` con modo `600`. Contenedor viejo `jquery-mis-plugins-spa-mysql` detenido y quitado sin borrar su volumen. Contenedor nuevo arriba; base nueva, usuario `framework_spa_user` y `stacks` con 7 filas.
- [x] T4 — S5 — inline — provisión del VPS. `infra/provision/provision-mysql-database.sh` creado; `bash -n` OK; docs de ejecución en `infra/README.md` y el plan.
- [x] T5 — S6 — inline — docs, páginas y Shiki. README, AGENTS, `references/env-files.md`, `infra/README.md`, `infra/php-fpm/notas-php-fpm.md` y las descripciones de las demos actualizados; `pnpm code-highlight` regeneró 60 bloques.
- [ ] T6 — S6 — inline — verificación final. `pnpm test` 11/11 y `pnpm build` OK; `pnpm dev` responde 200 en `node-mysql` y los endpoints Node/PHP devuelven 7 filas de `stacks`. Falta que el usuario ejecute la provisión del VPS y verifique los endpoints públicos.

## Log

- L1 (2026-12-05, pedido original, verbatim):

```text
----  Plan  --  Nueva Base de Datos en Local y en el VPS  -----

Necesito para este proyecto una nueva base de datos tanto en local como en el VPS
para no depender de la base de datos de jquery y crear un nombre de usuario para esta base de datos.
```

- L2 (2026-12-05, decisiones del usuario): base `framework_spa_with_jquery_and_vanilla` y usuario `framework_spa_user`; recrear el MySQL local con nombre del proyecto y conservar el volumen viejo; dejar intactas la base y el usuario legacy del VPS; el script del VPS lo ejecuta el usuario; contraseñas aleatorias distintas para local y VPS.
- L3 (2026-12-05, aprobación): el usuario aprobó el plan con «dale».
- L4 (2026-12-05, entornos): la regla de permisos bloquea la edición de `.env` y `.env.example`. Se ejecutó el script seguro `update-db-env.mjs`: actualizó `.env`, `.env.production`, `.env.example`, `.env.production.example` y `api/.env.example` con los nombres nuevos y contraseñas de 48 caracteres, sin mostrarlas. Respaldo previo en `/tmp/opencode/env-backup-2026-12-05/`.
- L5 (2026-12-05, MySQL local): el primer `docker compose up` heredó las variables viejas exportadas en la shell y creó `jquery_mis_plugins_spa` en el volumen nuevo. Se corrigió: contenedor abajo, volumen nuevo borrado y `docker compose up -d` con el `.env` nuevo. La base y el usuario legacy del volumen viejo siguen intactos.
- L6 (2026-12-05, verificación local): `framework_spa_with_jquery_and_vanilla` y `framework_spa_user` existen; `stacks` tiene 7 filas; el usuario de la app lee la tabla; Node `/mysql/query` y `query.php` devuelven las 7 filas. `pnpm test` 11/11; `pnpm build` OK; `pnpm code-highlight` 60 bloques.
- L7 (2026-12-05, pendiente VPS): ejecutar `./deploy.sh`, copiar el script y el seed, correr la provisión y verificar `framework_spa_user`, `stacks` y los endpoints públicos. La base y el usuario legacy no se tocan.
- L8 (2026-12-05, dev server): `pnpm dev` levantó en `9876`; la página `demos/backend/node-mysql` respondió 200; `POST {SITE_BASE}/api/mysql/query` y `POST {SITE_BASE}/app/services/mysql/query.php` devolvieron `total: 7`. `pnpm stop:dev` cerró el proceso.
