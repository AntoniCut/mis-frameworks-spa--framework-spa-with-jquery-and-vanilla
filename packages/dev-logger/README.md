# @antonydevtech/dev-logger

Logger de desarrollo para navegador y Node, sin dependencias. Añade `[scope]`,
filtra por nivel y usa `%c` en el navegador o salida plana en Node.

## Instalación

```bash
pnpm add @antonydevtech/dev-logger
```

## Uso

```js
import { createLogger } from '@antonydevtech/dev-logger';

const log = createLogger({
    scope: 'mi-app',
    version: '1.0.0',
});

log.banner();
log.section('Routing');
log.info('ruta cargada', { path: '/demo' });
log.success('listo');
log.warn('aviso');
log.error('fallo', new Error('detalle'));
log.debug('detalle');
```

## Opciones

`createLogger(options)` devuelve un logger congelado. `scope` es obligatorio y no vacío.

| Opción | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `scope` | `string` | — | Prefijo `[scope]` de cada salida. Obligatorio. |
| `version` | `string` | `''` | Versión que muestra `banner()`. |
| `level` | `'debug' \| 'info' \| 'success' \| 'warn' \| 'error' \| 'silent'` | `'debug'` | Severidad mínima que se imprime. |
| `color` | `true \| false \| 'auto'` | `'auto'` | `'auto'` usa `%c` solo en navegador. |
| `console` | `Console` | `globalThis.console` | Consola de salida; inyectable para tests. |

## Métodos

| Método | Nivel | Salida |
| --- | --- | --- |
| `banner(message?)` | presentación | Franja de arranque con `scope`, `version` y mensaje. |
| `section(title?)` | presentación | Separador de sección. |
| `debug(...args)` | `debug` | Detalle de depuración. |
| `info(...args)` | `info` | Información general. |
| `success(...args)` | `success` | Confirmación. |
| `warn(...args)` | `warn` | Aviso. |
| `error(...args)` | `error` | Error. |

Los argumentos se pasan crudos a la consola: los objetos no se serializan.

## Navegador y Node

- En navegador, `color: 'auto'` usa `%c` y colores.
- En Node, la salida es plana: `[scope] mensaje`.
- `level: 'silent'` apaga todas las salidas.
- El logger no hace monkey-patch de `console` ni registra instancias globales.

## Scripts clásicos

Un script clásico no puede importar un módulo ESM. Un módulo puente publica
la fábrica en `globalThis.DevLogger`:

```html
<script type="module">
    import '@antonydevtech/dev-logger/global.js';
</script>

<script>
    const log = globalThis.DevLogger.createLogger({
        scope: 'mi-script-clasico',
    });
</script>
```

El import map o el bundler del sitio tiene que resolver `@antonydevtech/dev-logger`.

## Producción

El paquete incluye `src/index.prod.js`, el entrypoint no-op que el build de este
framework usa para reemplazar el logger completo en producción. No es un export
público: el paquete publicado sigue exponiendo el logger de desarrollo en `.`.

## Licencia

ISC.
