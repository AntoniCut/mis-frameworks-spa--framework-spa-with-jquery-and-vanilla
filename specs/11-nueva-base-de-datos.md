# SPEC 11 — Base de datos propia en local y en el VPS

> **Estado:** Implementada
> **Depende de:** SPEC 10 (`specs/10-jquery-and-vanilla-node-api.md`)
> **Referencia:** `references/plan/11-nueva-base-de-datos.md`
> **Fecha:** 2026-12-05
> **Objetivo:** Crear la base `framework_spa_with_jquery_and_vanilla` y el usuario `framework_spa_user` en local y en el VPS, y conmutar PHP y Node a ellos sin tocar la base legacy de jQuery.

## Por qué existe

Hoy el demo lee `jquery_mis_plugins_spa` con `jquery_user`, la misma base y el mismo usuario que usa el sitio legacy `jquery.antonydev.tech`. Este proyecto necesita una base y un usuario propios para poder evolucionar sin arrastrar los datos ni los permisos del curso. La base y el usuario viejos no se eliminan: el sitio legacy sigue dependiendo de ellos.

## Alcance

**Entra:**

- Crear la base `framework_spa_with_jquery_and_vanilla` y el usuario `framework_spa_user` en el MySQL local y en el MySQL del VPS.
- Recrear el MySQL local con el contenedor `framework-spa-with-jquery-and-vanilla-mysql` y el volumen `framework-spa-with-jquery-and-vanilla_mysql_data`.
- Parametrizar `docker-compose.yml` con `MYSQL_DATABASE` y `MYSQL_USER` del `.env`.
- Hacer idempotente el seed de `stacks` con `INSERT IGNORE`.
- Agregar `infra/provision/provision-mysql-database.sh` para crear base, usuario y tabla en el VPS.
- Cambiar los defaults de PHP y Node a los nombres nuevos.
- Actualizar `.env.example`, `.env.production.example`, `api/.env.example`, los `.env` reales (ignorados) y la documentación viva.
- Regenerar `src/markdown-shiki/` con `pnpm code-highlight`.

**Fuera de alcance:**

- Eliminar, revocar o migrar `jquery_mis_plugins_spa` o `jquery_user`.
- Migrar datos del sitio legacy o cambiar su API en el puerto 3200.
- Cambiar el esquema de `stacks` o agregar tablas nuevas.
- Tocar nginx, systemd, puertos o el motor SPA.
- Commitear `.env`, `.env.production` o `deploy.sh`.

## Modelo de datos

- Base: `framework_spa_with_jquery_and_vanilla`, `utf8mb4` y `utf8mb4_unicode_ci`.
- Usuario: `framework_spa_user`.
  - Local: creado por el entrypoint de Docker con todos los permisos sobre la base.
  - VPS: creado para `localhost` y `127.0.0.1`, con `SELECT` sobre la base.
- Tabla: la actual `stacks` (`id`, `slug`, `title`, `path`, `sort_order`) con sus siete filas de seed.
- Contraseñas: aleatorias, distintas para local y VPS, guardadas solo en `.env` y `.env.production`.

## Plan de implementación

1. Crear la rama `feat/nueva-base-de-datos`, esta spec, `odd/tasks/11-nueva-base-de-datos.md` y `references/plan/11-nueva-base-de-datos.md`.
2. Actualizar `docker-compose.yml`, `docker/mysql/init/01-stacks.sql` y las plantillas `.env.example`, `.env.production.example` y `api/.env.example`.
3. Generar las contraseñas y actualizar los `.env` reales sin mostrarlas.
4. Recrear el MySQL local: respaldar el volumen viejo a `/tmp`, detener y quitar el contenedor viejo, y levantar el nuevo con `docker compose up -d`. Verificar `stacks` con siete filas.
5. Cambiar los defaults de `api/src/mysql-query.js` y `src/services/mysql/query.php`.
6. Agregar `infra/provision/provision-mysql-database.sh` y actualizar `infra/README.md`, `infra/php-fpm/notas-php-fpm.md`, `README.md`, `AGENTS.md` y `references/env-files.md`.
7. Actualizar las copias visibles de las demos y regenerar Shiki.
8. Verificar local con `pnpm test`, `pnpm build` y los dos endpoints. Dejar listos los comandos del VPS para que los ejecute el usuario.

## Criterios de aceptación

- [x] El contenedor local se llama `framework-spa-with-jquery-and-vanilla-mysql` y usa el volumen nuevo.
- [x] La base local `framework_spa_with_jquery_and_vanilla` existe, tiene la tabla `stacks` con siete filas y el usuario `framework_spa_user` puede leerla.
- [x] Los endpoints PHP y Node locales devuelven filas de `stacks`.
- [x] `pnpm test` y `pnpm build` terminan sin errores.
- [ ] El script del VPS crea la base y el usuario de forma idempotente y no imprime contraseñas. `bash -n` pasa; falta ejecutarlo en el VPS.
- [x] La documentación y las páginas muestran los nombres nuevos.
- [x] `git status` no muestra `.env`, `.env.production` ni `deploy.sh`.
- [x] La base y el usuario legacy siguen documentados como intactos.

## Verificación observada

- Local: contenedor `framework-spa-with-jquery-and-vanilla-mysql` con el volumen `framework-spa-with-jquery-and-vanilla_mysql_data`; base nueva, usuario `framework_spa_user` en `%` y `stacks` con 7 filas.
- `pnpm test` → 11/11; `pnpm build` → OK; `pnpm code-highlight` → 60 bloques.
- `POST /mysql/query` en Node → 7 filas de `stacks`; `query.php` por `php-cgi` → 7 filas.
- `pnpm dev` → página `node-mysql` 200; endpoints Node y PHP → `total: 7`.
- Respaldo del entorno y de la base viejos en `/tmp/opencode/env-backup-2026-12-05/` (archivos `600`).
- VPS: pendiente de ejecutar `infra/provision/provision-mysql-database.sh` y verificar los endpoints públicos.

## Decisiones

- **Sí:** `framework_spa_with_jquery_and_vanilla` y `framework_spa_user`. Coinciden con el repo y evitan colisiones con otros demos del subdominio.
- **Sí:** recrear el MySQL local con nombre del proyecto. El volumen viejo solo tiene el seed y se conserva como respaldo.
- **Sí:** dejar intactas la base y el usuario legacy en el VPS. El sitio `jquery.antonydev.tech` no se toca.
- **Sí:** `SELECT` para el usuario del VPS. Los endpoints son de solo lectura y el seed lo aplica el administrador.
- **Sí:** script idempotente ejecutado por el usuario en el VPS. El agente no tiene acceso SSH sin contraseña.
- **Sí:** contraseñas aleatorias distintas para local y VPS, guardadas solo en archivos ignorados.
- **No:** borrar el volumen local viejo, revocar permisos del usuario legacy o migrar sus datos.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| El contenedor local viejo pertenece a otro compose project y no lo ve `docker compose down`. | Detenerlo y quitarlo por nombre; el volumen se conserva. |
| El MySQL del VPS pide contraseña para root en vez de autenticación por socket. | El script muestra el fallback `sudo mysql`; no se piden credenciales en el chat. |
| El MySQL del VPS es anterior a 5.7.6 y no soporta `CREATE USER IF NOT EXISTS`. | Revisar `SELECT VERSION()` antes de ejecutar. |
| El `.env` del VPS conserva la base vieja si se ejecuta el script antes del deploy. | Orden obligatorio: actualizar `.env.production`, `./deploy.sh` y después el script. |
| El HTML de Shiki queda desfasado. | Regenerar con `pnpm code-highlight` y revisar el diff. |
| Se exponen secretos en docs o commits. | Solo placeholders; los archivos reales siguen ignorados y no se imprimen. |

## Qué **no** entra en esta spec

- Borrar o revocar la base y el usuario legacy.
- Migrar datos del sitio legacy.
- Cambiar el esquema de `stacks`.
- Tocar el API legado del puerto 3200.
- Commitear archivos de entorno reales.
