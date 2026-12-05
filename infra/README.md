# infra/ — configuración del servidor de producción

El runtime de desarrollo y preview vive en `packages/spa-server/` (`@antonydevtech/spa-server`). Esta carpeta describe el proceso Node que atiende `{SITE_BASE}/api` en el VPS (este demo: `/framework-spa-with-jquery-and-vanilla/api/`). Nada de `infra/` se ejecuta con `pnpm dev` ni con `pnpm preview`.

```
infra/
├── nginx/       Site file del dominio + fragmentos: estáticos de v5 y {SITE_BASE}/api Node
├── php-fpm/     Notas operativas (dueño/permisos del .env)
├── systemd/     Units jquery-and-vanilla-node.service (nuevo) y jquery-node.service (legado)
└── provision/   Node 24, directorio /opt, enable de la unit y base MySQL del demo
```

## Las zonas

| Carpeta | Qué es | Cuándo corre |
|---|---|---|
| `api/` | runtime Node: routers compartidos, servidor standalone y dependencias del paquete | dev (`pnpm dev`) y prod (systemd `jquery-and-vanilla-node`) |
| `packages/spa-server/` | runtime de desarrollo y preview (Node, php-cgi). Preview no monta `/api` | solo local |
| `src/services/` | endpoints PHP (viajan en el build) | dev (php-cgi) y prod (PHP-FPM) |
| `infra/` | configuración del proceso Node de producción | solo en el VPS |

## Site file del dominio

- `nginx/mis-frameworks-spa.antonydev.tech.conf` es el site file en `mis-frameworks-spa.antonydev.tech`: web root `/var/www/mis-frameworks-spa.antonydev.tech`, hub en `/` (index pendiente), SPA en `/framework-spa-with-jquery-and-vanilla/`.
- El API Node va en `nginx/mis-frameworks-spa.antonydev.tech-api.conf`, copiado a `/etc/nginx/snippets/` e incluido en el server HTTPS. El fragmento proxya a `127.0.0.1:3300`.
- `nginx/jquery.antonydev.tech.conf` sigue siendo el site de `jquery.antonydev.tech` (Astro, v4, udemy, escuelait); ya no sirve este framework bajo subcarpeta.
- Se aplica a mano: backup del site file, copia del fragmento a `snippets/`, reemplazo del site file, `nginx -t` y `systemctl reload nginx`.

## API Node en producción

- Código en `/opt/jquery-and-vanilla-node-api`, fuera del web root.
- `jquery-and-vanilla-node.service` corre como `www-data`, `Restart=on-failure`, logs en `journalctl -u jquery-and-vanilla-node`.
- Escucha en `127.0.0.1:3300`. El `3200` es del `jquery-node` legado del sitio v5; el `3100` lo usa el API de `javascript.antonydev.tech` en el mismo VPS.
- `nginx/mis-frameworks-spa.antonydev.tech-api.conf` hace `proxy_pass http://127.0.0.1:3300/` sobre `/framework-spa-with-jquery-and-vanilla/api/`.
- Las páginas piden `api/tasks` y `api/mysql/query` relativos al `<base>` del demo.
- El `.env` del API en producción es el mismo `.env.production` que usa PHP. Vive en `/opt/jquery-and-vanilla-node-api/.env`, `root:www-data 640`. La plantilla versionada es `.env.production.example`. `api/.env.example` es solo la del paquete. Si no define `API_PORT`, el proceso usa `3300`.
- Antes del primer deploy, el `.env.production` real debe tener `API_PORT=3300`. Si conserva `3200`, el servicio nuevo choca con el `jquery-node` legado.
- `pnpm dev` monta los mismos routers en `/api` y lee el `.env` de la raíz (MySQL local en el `3307`).
- `pnpm preview` no monta este router. Las páginas Node muestran el fallo en el DOM. PHP con MySQL sigue en `app/services/mysql/query.php`.

### API legado del sitio v5

- `systemd/jquery-node.service` y `provision/provision-node-api.sh` siguen en el repo como referencia del runtime de 3200.
- El sitio `jquery.antonydev.tech/mis-plugins-spa/jquery-spa-with-method-load-from-jquery-v5/` sigue usando ese API legado.
- Este repo ya no despliega ese runtime: `deploy.sh` apunta al API nuevo en `/opt/jquery-and-vanilla-node-api` y reinicia `jquery-and-vanilla-node`.
- Si necesitás volver atrás, cambiá el `proxy_pass` del fragmento a `127.0.0.1:3200`, `nginx -t` y recargá. El servicio legado no se toca.

## Orden en el VPS

1. Como root, con esta carpeta presente: `bash infra/provision/provision-jquery-and-vanilla-node-api.sh`.
2. Copiar `nginx/mis-frameworks-spa.antonydev.tech-api.conf` a `/etc/nginx/snippets/`. Actualizar el site file con `nginx/mis-frameworks-spa.antonydev.tech.conf`. `nginx -t` y recargar.
3. `./deploy.sh` arma el artefacto del API con `pnpm deploy`, lo sube a `/opt/jquery-and-vanilla-node-api`, sube el `.env.production` y hace `systemctl restart jquery-and-vanilla-node`. El VPS no instala dependencias.
4. Provisión de MySQL: copiar `infra/provision/provision-mysql-database.sh` y `docker/mysql/init/01-stacks.sql` al VPS y ejecutar el script con el `.env` del web root. Crea la base `framework_spa_with_jquery_and_vanilla`, el usuario `framework_spa_user` con `SELECT` en `localhost` y `127.0.0.1`, y aplica el seed de `stacks`. No toca `jquery_mis_plugins_spa` ni `jquery_user`.
5. Verificar `curl -s http://127.0.0.1:3300/health`, los endpoints de MySQL y `{SITE_BASE}/api/health`.

El provision no instala ni reemplaza el motor de base de datos; solo crea la base y el usuario del demo.
