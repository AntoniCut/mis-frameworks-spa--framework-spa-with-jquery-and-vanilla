# Demos en los starters

> **Estado:** Propuesta
> **Fecha:** 2026-12-05
> **Objetivo:** Definir qué demos se pueden agregar a un starter por motor, cuáles necesitan backend y qué copiar o filtrar desde el demo del monorepo.

## Dos tipos de demo

### Frontend

Son las que no necesitan servidor propio:

- HTML, CSS y JavaScript.
- jQuery y jQuery UI.
- Páginas de contenido de React o Astro, siempre que sean estáticas.
- Cualquier demo que solo consuma APIs públicas o datos locales.

Se pueden agregar a `starter-jquery` sin tocar el backend. El motor jQuery ya está instalado y el build copia sus vendors.

Si una demo necesita un build real de React o Astro, deja de ser una página estática: requiere su propio bundler, dependencias y pipeline. Eso ya no pertenece a un starter jQuery mínimo.

### Backend

Son las que necesitan `api/`, PHP o MySQL:

- `demos/backend/php` → `src/services/php/validate.php`.
- `demos/backend/php-con-mysql` → `src/services/mysql/query.php` y MySQL.
- `demos/backend/node-express` → `api/tasks`.
- `demos/backend/node-mysql` → `api/mysql/query` y MySQL.

Un `starter-jquery` frontend-only no las puede ejecutar:

- No tiene `api/`.
- No tiene `src/services/php` ni `src/services/mysql`.
- No tiene MySQL ni variables `MYSQL_*`.
- El dev-server de `spa-server` importa `api/src/mysql-query.js` y `api/src/tasks-router.js` al arrancar, así que sin `api/` directamente falla.

Para backend hay dos caminos:

1. **Mantener `starter-jquery` frontend-only** y no incluir esas demos. Es lo recomendado para una plantilla limpia.
2. **Crear `starter-jquery-full`**, con `api/`, servicios PHP, MySQL, Docker y provisión. Es otro template, con otro alcance y otro despliegue.

## Cómo agregar una demo frontend

1. Crear la página en `src/pages/…`.
2. Crear los fragmentos en `src/pages-components/…`.
3. Agregar estilos en `src/scss/…` y scripts en `src/scripts/…`.
4. Crear `src/routes/route-*.js` y registrarlo en `src/routes/route-manifest.js`.
5. Agregar el enlace en `src/components/layout/layout-navbar.html` y `layout-footer.html`.
6. Si la home tiene tarjetas, agregar la entrada correspondiente.
7. Instalar en el `package.json` del starter cualquier dependencia nueva.
8. Verificar con `pnpm dev` y `pnpm build`.

## Qué copiar del monorepo

Si se parte del demo completo, copiar solo lo necesario y filtrar:

- Rutas de `demos/frontend/*` y, si aplica, la página de `engine/jquery-spa-core`.
- No copiar `demos/backend/*`.
- No copiar `src/services/php` ni `src/services/mysql`.
- No copiar `api/`, `docker/`, `infra/` ni variables `MYSQL_*`.
- No copiar `src/engines/vanilla` si el starter es solo jQuery.
- Quitar del navbar, footer y home los enlaces y tarjetas de backend.
- Quitar el bloque de vanilla del `index.html` si se quiere un starter mínimo.

## Recomendación de plantillas

| Plantilla | Contenido | Uso |
|---|---|---|
| `starter-jquery` | Home, demos frontend, motor jQuery | Proyectos jQuery sin backend |
| `starter-jquery-full` | Starter jQuery + API/PHP/MySQL | Proyectos que necesitan backend |
| `starter-vanilla` | Home, demos frontend, motor vanilla | Proyectos vanilla sin backend |
| Monorepo | Demo completa con los dos motores y backend | Desarrollo y pruebas de integración |

El starter no debería repetir todo el demo del monorepo. Cuanto más chico, más rápido de clonar y más claro para el desarrollador.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Copiar rutas backend que fallan sin API | Filtrar `demos/backend/*` y sus enlaces. |
| Dejar el navbar/footer con enlaces rotos | Revisar los tres grupos y la home. |
| Faltan dependencias de una demo | Declararlas en el `package.json` del starter. |
| El starter crece y se vuelve otro monorepo | Mantener una plantilla mínima y otra full. |
| El dev-server falla sin `api/` | Hacer opcional el montaje de `/api` en `spa-server`. |
| El motor no seleccionado queda referenciado | Configurar solo `SPA_ENGINE=jquery` o `vanilla` y limpiar el bloque del otro motor. |

## Referencias

- `references/arquitectura/01-publicacion-npm-y-starter.md`.
- `references/arquitectura/02-starters-por-motor.md`.
- `src/routes/route-manifest.js`.
- `src/components/layout/layout-navbar.html` y `layout-footer.html`.
- `src/pages-components/home-description.html`.
- `packages/spa-server/src/dev-server.js` (`loadProjectApiRouters`).
- `src/services/php/validate.php` y `src/services/mysql/query.php`.
- `api/src/mysql-query.js` y `api/src/tasks-router.js`.
