# Plan — Nueva base de datos en local y en el VPS

## Contexto

- Hoy el demo usa `jquery_mis_plugins_spa` y `jquery_user`, compartidos con el sitio legacy `jquery.antonydev.tech`.
- El MySQL local corre en Docker sobre el puerto `3307`; el del VPS es el MySQL del sistema en `3306`.
- La única tabla que usa el demo es `stacks`, con siete filas de seed.
- PHP y Node solo ejecutan lecturas sobre esa tabla.

## Decisiones

- Base `framework_spa_with_jquery_and_vanilla`, usuario `framework_spa_user`.
- Contenedor local `framework-spa-with-jquery-and-vanilla-mysql` y volumen `framework-spa-with-jquery-and-vanilla_mysql_data`.
- Recrear el MySQL local. El volumen viejo se conserva como respaldo y no se borra.
- En el VPS, crear el usuario para `localhost` y `127.0.0.1` con `SELECT` sobre la base nueva.
- Dejar intactas `jquery_mis_plugins_spa` y `jquery_user`; el sitio legacy no se toca.
- Contraseñas aleatorias distintas para local y VPS, guardadas solo en `.env` y `.env.production`.
- El script del VPS lo ejecuta el usuario; el agente no tiene SSH sin contraseña.

## Archivos

| Archivo | Cambio |
|---|---|
| `docker-compose.yml` | `MYSQL_DATABASE` parametrizada, contenedor y volumen nuevos |
| `docker/mysql/init/01-stacks.sql` | Encabezado genérico e `INSERT IGNORE` |
| `.env.example`, `.env.production.example`, `api/.env.example` | Nombres nuevos y placeholders |
| `.env`, `.env.production` | Nombres y contraseñas reales; ignorados por git |
| `api/src/mysql-query.js` | Defaults nuevos |
| `src/services/mysql/query.php` | Defaults nuevos |
| `infra/provision/provision-mysql-database.sh` | Nuevo. Crea base, usuario, grants y seed en el VPS |
| `infra/README.md` | Provision de MySQL y orden de ejecución |
| `infra/php-fpm/notas-php-fpm.md` | Defaults nuevos |
| `README.md`, `AGENTS.md`, `references/env-files.md` | Nombres, provisión y convivencia con el legado |
| `src/pages-components/stack/php-mysql/php-mysql-description.html` | Nombre de la base y del usuario |
| `src/pages-components/stack/node-mysql/node-mysql-description.html` | Nombre de la base y del usuario |
| `src/markdown-shiki/` | Regenerado con `pnpm code-highlight` |
| `specs/11-nueva-base-de-datos.md`, `odd/tasks/11-nueva-base-de-datos.md` | Artefactos ODD |

## Pasos

1. Crear la rama, la spec, el ODD y este plan.
2. Actualizar compose, seed, plantillas y defaults de PHP/Node.
3. Generar las contraseñas y actualizar los `.env` reales sin mostrarlas.
4. Respaldar el MySQL local viejo en `/tmp`, detener y quitar el contenedor viejo, y levantar el nuevo.
5. Verificar la base local y los endpoints.
6. Actualizar docs y páginas, y regenerar Shiki.
7. Ejecutar `pnpm test` y `pnpm build`.
8. Entregar los comandos del VPS para que el usuario los ejecute.

## Verificación local

```bash
docker compose exec -T -e MYSQL_PWD="$MYSQL_PASSWORD" mysql \
  mysql -u"$MYSQL_USER" -D "$MYSQL_DATABASE" -e "SELECT COUNT(*) AS filas FROM stacks;"

pnpm test
pnpm build
```

Después de `pnpm refresh` y con el dev server levantado:

```bash
curl -s -X POST "http://localhost:9876/framework-spa-with-jquery-and-vanilla/app/services/mysql/query.php" \
  -H 'Content-Type: application/json' \
  -d '{"sql":"SELECT id, slug, title FROM stacks ORDER BY id"}'

curl -s -X POST "http://localhost:9876/framework-spa-with-jquery-and-vanilla/api/mysql/query" \
  -H 'Content-Type: application/json' \
  -d '{"sql":"SELECT id, slug, title FROM stacks ORDER BY id"}'
```

## Provisión del VPS

> El host real no se hardcodea en el repo. Reemplazá `<VPS_HOST>` por el host o la IP de tu VPS al ejecutar.

El usuario ejecuta, en este orden:

```bash
./deploy.sh
scp infra/provision/provision-mysql-database.sh docker/mysql/init/01-stacks.sql \
  root@<VPS_HOST>:/tmp/
ssh root@<VPS_HOST> \
  'bash /tmp/provision-mysql-database.sh /var/www/mis-frameworks-spa.antonydev.tech/framework-spa-with-jquery-and-vanilla/.env /tmp/01-stacks.sql'
ssh root@<VPS_HOST> 'systemctl restart jquery-and-vanilla-node'
```

Verificación:

```bash
ssh root@<VPS_HOST> "mysql -uroot -e \"SHOW GRANTS FOR 'framework_spa_user'@'localhost'; SELECT COUNT(*) FROM framework_spa_with_jquery_and_vanilla.stacks;\""
curl -s http://127.0.0.1:3300/health
curl -s -X POST https://mis-frameworks-spa.antonydev.tech/framework-spa-with-jquery-and-vanilla/api/mysql/query \
  -H 'Content-Type: application/json' \
  -d '{"sql":"SELECT id, slug, title FROM stacks ORDER BY id"}'
```

La base y el usuario viejos se comprueban, no se modifican.

## Commits propuestos

| # | Mensaje | Contenido |
|---|---|---|
| 1 | `docs(spec): add spec 11 for the project database` | Spec, ODD y plan 11 |
| 2 | `feat(mysql): move local and production to a project-owned database` | Compose, seed, env de ejemplo, defaults y script del VPS |
| 3 | `docs(mysql): document the new database and provisioning` | README, AGENTS, infra, referencias, páginas y Shiki |

El agente no commitea: deja el diff y el mensaje para que el usuario revise y commitee.

## PR propuesta

**Título:** `feat(mysql): add a project-owned database for local and production`

**Descripción:**

```md
## Qué
Crea la base `framework_spa_with_jquery_and_vanilla` y el usuario `framework_spa_user` en local y en el VPS, y conmuta PHP y Node a ellos.

## Por qué
El demo no debe depender de `jquery_mis_plugins_spa` ni de `jquery_user`, que pertenecen al sitio legacy.

## Cambios
- Compose local parametrizado, contenedor y volumen nuevos.
- Seed idempotente y script de provisión para el VPS.
- Defaults de PHP/Node y plantillas de entorno.
- Docs, páginas y Shiki regenerado.

## Verificación
- `pnpm test`
- `pnpm build`
- Endpoints PHP y Node contra `stacks`
- Provisión y endpoints del VPS (las ejecuta el usuario)

## Riesgos
- La base y el usuario legacy quedan intactos.
- El script del VPS asume root por socket y lo ejecuta el usuario.
```

## Riesgos y secretos

- No imprimir ni commitear contraseñas; `.env` y `.env.production` siguen ignorados.
- El contenedor local viejo pertenece a otro compose project: se quita por nombre.
- El volumen local viejo se conserva; no se borra.
- Confirmar `SELECT VERSION()` en el VPS antes de ejecutar el script.
- No tocar `jquery_mis_plugins_spa` ni `jquery_user`.
