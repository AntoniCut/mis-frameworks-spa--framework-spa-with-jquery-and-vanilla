# SPEC 13 — `@antonydevtech/dev-logger`

> **Estado:** Implementada
> **Depende de:** SPEC 08 (`specs/08-scope-npm-y-motor.md`)
> **Referencia:** `references/plan/13-dev-logger.md`
> **Fecha:** 2026-12-06
> **Objetivo:** Crear el paquete `@antonydevtech/dev-logger`, un logger de desarrollo con API explícita, niveles separados del color, renderizador de navegador y respaldo plano, sin dependencias y sin monkey-patch de `console`.

## Por qué existe

Hoy los `console.*` se reparten sin contrato entre el plugin, el core, el sitio, `spa-server` y `spa-build`: banners distintos, colores sueltos y ningún filtro por nivel. Eso hace ruido en desarrollo y deja la eliminación en producción atada a un reemplazo manual.

`dev-logger` centraliza el formato y el filtrado en un paquete del workspace. La eliminación en producción se resuelve en una spec aparte con un entrypoint no-op; esta spec solo crea el logger de desarrollo.

## Alcance

**Entra:**

- Crear `packages/dev-logger/` como `@antonydevtech/dev-logger` (`"type": "module"`, `"private": true`, `0.1.0`, sin dependencias).
- Registrar el paquete en `pnpm-workspace.yaml` y en `jsconfig.json`.
- API `createLogger(options)` con los métodos `banner`, `section`, `debug`, `info`, `success`, `warn` y `error`.
- Nivel (`level`) separado del color (`color`): `level` filtra, `color` decide si se emite `%c`.
- Renderizador de navegador (`%c`) y renderizador plano para Node/consolas sin estilos, con detección automática y overrides explícitos.
- Objetos pasados como argumentos crudos a la consola, sin `JSON.stringify`.
- Tipos JSDoc del paquete y declaración de módulo para `checkJs`.
- Tests con `node:test` y consola falsa.
- Incluir el test del paquete en el `pnpm test` de la raíz.

**Fuera de alcance:**

- Monkey-patch de `console` o registro global de loggers.
- `index.prod.js` / no-op de producción (spec aparte).
- Sustituir los `console.*` existentes del plugin, core, sitio o paquetes (unidades posteriores).
- Integración con `spa-build` o `spa-server` (copias, import maps, variables de entorno).
- Timestamps, transportes, archivos de log o `SPA_ENV`/`NODE_ENV`.
- Publicación en npm (`files`, `publishConfig`, `repository`, README).
- Persistencia o niveles configurables en caliente (`setLevel`).

## Contrato

### Uso

```js
import { createLogger } from '@antonydevtech/dev-logger';

const log = createLogger({
    scope: 'jquery-spa-core',
    version: '5.0.0',
});

log.banner();
log.section('Routing');
log.info('ruta cargada', { path: '/demo', ms: 42 });
log.success('plugin listo');
log.warn('selector sin coincidencias', { selector: '#app' });
log.error('fallo al cargar', error);
log.debug('estado interno', state);
```

### Opciones

| Opción | Tipo | Por defecto | Regla |
| --- | --- | --- | --- |
| `scope` | `string` | — | Obligatorio, no vacío. Prefijo `[scope]` de cada salida. |
| `version` | `string` | `''` | Opcional. Solo se muestra en `banner()`. |
| `level` | `'debug' \| 'info' \| 'success' \| 'warn' \| 'error' \| 'silent'` | `'debug'` | Severidad mínima que se imprime. `'silent'` apaga todo. |
| `color` | `true \| false \| 'auto'` | `'auto'` | `'auto'` usa `%c` solo si hay navegador. |
| `console` | `Console` | `globalThis.console` | Inyectable; debe exponer `log()`. |

`createLogger` lanza `TypeError` si `scope` falta o está vacío, si `level` es desconocido, si `color` no es válido o si `console` no expone `log()`. El logger devuelto está congelado.

### Niveles

| Método | Severidad | Método de consola | Color de navegador |
| --- | --- | --- | --- |
| `debug` | 10 | `debug` (respaldo `log`) | `#9b59b6` |
| `info` | 20 | `log` | `#3498db` |
| `success` | 20 | `log` | `#2ecc71` |
| `warn` | 30 | `warn` (respaldo `log`) | `#f1c40f` |
| `error` | 40 | `error` (respaldo `log`) | `#e74c3c` |

- `level` es un umbral de severidad, no un color: `success` comparte severidad con `info` para el filtro y se distingue por método y color.
- `banner()` y `section()` son presentación: se imprimen salvo con `level: 'silent'`.
- Si la consola inyectada no tiene `debug`, `warn` o `error`, se usa `log`.
- Los argumentos se pasan a la consola sin serializar; un objeto llega como la misma referencia.

### Formato

- Navegador: `%c[scope]%c mensaje` con estilos `%c`; el `banner()` usa la franja grande (`background:#3498db; color:gold; padding:20px; font-size:20px; font-weight:bold`).
- Plano: `[scope] mensaje` en una sola llamada a la consola; el `banner()` y `section()` agregan separadores `-----`.
- `banner(message?)` arma `-----  scope  -  versión X  -  message  -----` con las partes presentes.

## Plan de implementación

1. Crear la rama `feat/dev-logger`, esta spec, el plan y el ODD.
2. Crear `packages/dev-logger/` con `levels.js`, `renderers.js` e `index.js` y sus tipos JSDoc.
3. Registrar el paquete en `pnpm-workspace.yaml`, `jsconfig.json` y el `pnpm test` raíz.
4. Escribir los tests con `node:test` y consola falsa.
5. Documentar el paquete en `AGENTS.md` y completar la verificación de esta spec.

## Criterios de aceptación

- [x] Existe `packages/dev-logger/` como `@antonydevtech/dev-logger` en el workspace, sin dependencias.
- [x] `createLogger` valida `scope`, `level`, `color` y `console`, y devuelve un logger congelado.
- [x] Los siete métodos existen y respetan la tabla de niveles.
- [x] `level` filtra sin alterar el color; `color` estiliza sin alterar la severidad.
- [x] Los objetos se pasan crudos a la consola (sin `JSON.stringify`).
- [x] `banner()` incluye `scope`, `version` y el mensaje opcional; `section()` incluye el título.
- [x] En Node sin estilos la salida es plana; con `color: true` se emite `%c`.
- [x] Una consola sin `debug`/`warn`/`error` cae en `log`.
- [x] `level: 'silent'` no toca la consola en ningún método.
- [x] Ningún archivo del paquete importa rutas de `src/` ni de otros paquetes del repo.
- [x] `pnpm --filter @antonydevtech/dev-logger test` y `pnpm test` pasan.
- [x] `jsconfig.json` incluye el paquete y `pnpm-workspace.yaml` lo registra.

## Verificación

| Comando / comprobación | Resultado |
| --- | --- |
| `pnpm --filter @antonydevtech/dev-logger test` | 13/13 (2026-12-06) |
| `pnpm test` | 28/28: API 11 + `spa-server` 4 + `dev-logger` 13 |
| `rg "console\\s*=" packages/dev-logger` | Sin coincidencias (`rg` no está instalado; verificado con grep) |
| `rg "from ['\\\"].*src/" packages/dev-logger/src` | Sin coincidencias |

## Decisiones

- **Sí:** API explícita por `createLogger({ scope, version })`; sin monkey-patch ni singleton global.
- **Sí:** `level` y `color` como ejes independientes.
- **Sí:** navegador primero y respaldo plano para Node, con `color: 'auto'` y overrides.
- **Sí:** consola inyectable para tests y para integrar transportes futuros.
- **Sí:** cero dependencias y objetos crudos como argumentos.
- **No:** timestamps por defecto (la consola del navegador ya los muestra).
- **No:** `setLevel` en caliente en 0.1.0.
- **No:** integración con el sitio en esta spec.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Colores fijos poco legibles en algún tema del navegador | Son los mismos de la consola actual; `color: false` permite salida plana |
| `success` comparte severidad con `info` y sorprende al filtrar | Documentado en la tabla de niveles |
| Consumidores empaquetan el logger completo en producción | La spec del no-op lo reemplaza; hasta entonces es solo desarrollo |
| Consolas parciales en runtimes no navegador | Respaldo a `log` y tests dedicados |

## Qué **no** entra en esta spec

- Reemplazar los `console.*` del repositorio.
- Publicar el paquete.
- Configurar el no-op de producción.
- Añadir un `README.md` al paquete.
