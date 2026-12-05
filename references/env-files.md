# Variables de entorno y archivos `.env`

Esta guía explica qué archivo `.env` se usa en cada entorno, cuáles se versionan y cuáles nunca se commitean. La regla corta: los `.example` son plantillas versionadas; los archivos reales (`.env`, `.env.production`, `api/.env`) son locales, ignorados por git y contienen los valores que no deben publicarse.

## Camino rápido

1. **Local:** `cp .env.example .env` y completá los `MYSQL_*` locales.
2. **Producción (si no existe):** `cp .env.production.example .env.production`, completá los `MYSQL_*` del VPS y dejá `API_PORT=3300`.
3. **Override del API (opcional):** `cp api/.env.example api/.env`.
4. Verificá que los archivos reales no aparezcan en `git status`.

## Modelo mental

Hay dos ejes que conviene separar:

- **Real vs plantilla:** `.env` es real; `.env.example` es la plantilla.
- **Local vs producción:** `.env` es local; `.env.production` es producción.

Los `.example` no se cargan en runtime. Solo documentan las variables y muestran placeholders. Los archivos reales sí se cargan y nunca se commitean.

## Base de datos del proyecto

Este demo usa su propia base y su propio usuario:

- Base: `framework_spa_with_jquery_and_vanilla`.
- Usuario: `framework_spa_user`.
- Local: el contenedor `framework-spa-with-jquery-and-vanilla-mysql` la crea desde `.env` en el primer arranque del volumen.
- VPS: `infra/provision/provision-mysql-database.sh` la crea y aplica el seed de `stacks` después de `deploy.sh`.
- La base y el usuario legacy `jquery_mis_plugins_spa` / `jquery_user` no se modifican.

## Los archivos

| Archivo | ¿Versionado? | Qué contiene | Quién lo lee |
|---|---|---|---|
| `.env` (raíz) | **No**, ignorado | Valores reales de desarrollo: puertos del dev server, `SITE_BASE`, `SPA_ENGINE`, `CHOKIDAR_*` y MySQL local en `3307` | `pnpm dev`, Gulp/build, dev-server, PHP local y el API standalone si no hay `api/.env` |
| `.env.example` (raíz) | **Sí** | Plantilla de desarrollo con las mismas claves, sin secretos | Nadie en runtime; se copia a `.env` |
| `.env.production` (raíz) | **No**, ignorado | Valores reales de producción: `API_HOST`, `API_PORT` (opcional) y MySQL del VPS en `3306` | `deploy.sh` lo sube al VPS; allí lo leen PHP y Node como `.env` |
| `.env.production.example` (raíz) | **Sí** | Plantilla de producción, sin secretos | Nadie en runtime; se copia a `.env.production` |
| `api/.env` | **No**, ignorado | Override local opcional del paquete API (`API_HOST`, `API_PORT`, `MYSQL_*`) | `api/src/load-env.js` |
| `api/.env.example` | **Sí** | Plantilla del paquete API, sin secretos | Nadie en runtime; se copia a `api/.env` si querés override |

`api/.env.example` es un archivo oculto (empieza con punto). Si no lo ves en el explorador, usá `ls -la api` o `Ctrl+P` en el editor.

## Quién lee qué

| Proceso | Archivo que usa |
|---|---|
| `pnpm dev`, `pnpm refresh`, `pnpm build` | `.env` de la raíz |
| API standalone (`node api/src/server.js`) | `api/.env`; si no existe, `.env` de la raíz |
| Dev-server montando `/api` | `.env` de la raíz (no lee `api/.env`) |
| PHP local | `.env` de la raíz (`src/services/load-env.php` busca hacia arriba) |
| PHP en producción | `.env` del web root, subido desde `.env.production` |
| Node en producción | `/opt/jquery-and-vanilla-node-api/.env`, subido desde `.env.production` |
| `deploy.sh` | Lee `.env` para el build y `.env.production` para subir al VPS |

## Precedencia

- `api/src/load-env.js` carga primero `api/.env` y después el `.env` de la raíz.
- `dotenv` no pisa variables que ya existen en `process.env`: el primer archivo que define una clave gana.
- Las variables exportadas en la shell antes de arrancar el proceso también ganan sobre los archivos.
- En producción, el API carga `/opt/jquery-and-vanilla-node-api/.env`; `/opt/.env` normalmente no existe.
- `pnpm dev` no lee `api/.env`: si necesitás un override solo para el API en desarrollo, usá variables de shell o cambiá el `.env` de la raíz.

## Flujo local

```text
.env.example  --copiar-->  .env  --leen-->  pnpm dev / build / PHP local
                                      |
                                      +--> API standalone si no existe api/.env
```

## Flujo de producción

```text
.env.production.example  --copiar-->  .env.production
                                            |
                                      deploy.sh
                                            |
                   +------------------------+------------------------+
                   |                                                 |
        web root/.env (PHP)                        /opt/jquery-and-vanilla-node-api/.env (Node)
```

`deploy.sh` no despliega `.env` ni `.env.example`: sube `.env.production` como `.env` a los dos destinos, con permisos `640 root:www-data`. El `jquery-node` legado de `/opt/jquery-node-api` conserva su propio `.env` y este deploy no lo toca.

## Variables por archivo

| Variable | Dónde va | Para qué |
|---|---|---|
| `DEV_SERVER_PORT`, `PREVIEW_SERVER_PORT` | `.env` raíz | Puertos locales de dev y preview |
| `SITE_BASE` | `.env` raíz | Prefijo público que se hornea en el build |
| `SPA_ENGINE` | `.env` raíz | Motor `jquery` o `vanilla` que publica Gulp |
| `CHOKIDAR_*` | `.env` raíz | Watch de BrowserSync |
| `MYSQL_ROOT_PASSWORD` | `.env` raíz | Solo para el contenedor MySQL local |
| `API_HOST`, `API_PORT` | `.env.production` y `api/.env` | Escucha del proceso Node; si falta `API_PORT`, usa `3300` |
| `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE` | `.env` raíz y `.env.production` | PHP y Node; base `framework_spa_with_jquery_and_vanilla`, usuario `framework_spa_user`, local en `3307`, VPS en `3306` |

`SITE_BASE`, `SPA_ENGINE`, los puertos del dev server y `CHOKIDAR_*` no van en `.env.production`: el build ya viaja hecho al VPS.

## ¿Qué archivo edito?

| Quiero cambiar… | Edito… |
|---|---|
| El MySQL local | `.env` de la raíz |
| El MySQL del VPS | `.env.production` |
| `SITE_BASE` | `.env` de la raíz y regenero con `pnpm refresh` o `pnpm build` |
| El motor | `SPA_ENGINE` en `.env`, reinicio `pnpm dev` y regenero `app/` o `dist/` |
| El puerto del API | `.env.production` (`API_PORT=3300`) o lo dejo omitido para el default `3300` |
| Un override solo del API | `api/.env` |
| Nada de esto | No edito `app/`, `dist/` ni los `.env` remotos a mano |

## Seguridad

- Nunca commitees `.env`, `.env.production`, `api/.env` ni `deploy.sh`.
- Los `.example` solo llevan placeholders; nunca credenciales reales.
- En el VPS, el `.env` va con permisos `640 root:www-data` para que PHP-FPM lo lea y el resto del sistema no.
- Si un secreto se filtró, rotalo; borrarlo del commit no alcanza.
- `git status` no debe mostrar archivos `.env` reales. Podés comprobarlo con `git check-ignore -v .env.production`.

## Problemas comunes

| Síntoma | Causa probable |
|---|---|
| El API no arranca en el puerto esperado | `API_PORT` en `.env.production` sigue en `3200` o falta; el default es `3300` |
| PHP en producción conecta al `3307` | El `.env` del web root no tiene los permisos/owner correctos (`640 root:www-data`) |
| El API no ve una variable | `api/.env` o el `.env` de la raíz no la definen, o la shell ya la pisó |
| Cambié el motor y no se aplica | Falta reiniciar `pnpm dev` y regenerar `app/` o `dist/` |
| No encuentro `api/.env.example` | Es un archivo oculto; usá `ls -la api` |

## Checklist

- [ ] `.env` local existe y está ignorado por git.
- [ ] `.env.production` local existe, está ignorado y tiene `API_PORT=3300` o lo omite.
- [ ] `.env.example` y `.env.production.example` no contienen secretos reales.
- [ ] `git status` no muestra `.env`, `.env.production` ni `api/.env`.
- [ ] El `.env` del VPS conserva `640 root:www-data`.
- [ ] Después de cambiar una variable, reinicié el proceso que la lee.

## Ver también

- `AGENTS.md` → “URL base”, “Consulta MySQL” y “Demos PHP y Express”.
- `README.md` → “Consulta MySQL” y “Despliegue (Nginx)”.
- `infra/README.md` → API Node, provision, nginx y orden de despliegue.
- `api/src/load-env.js` → orden real de carga del API.
- `.gitignore` → reglas que ignoran los archivos reales y dejan pasar los `.example`.
