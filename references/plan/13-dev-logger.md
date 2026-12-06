# Plan — `@antonydevtech/dev-logger`

> Estado: en implementación (2026-12-06)
> Spec: `specs/13-dev-logger.md`
> Rama: `feat/dev-logger`

## Contexto

- Los `console.*` del repo no tienen contrato común: el plugin v5 usa un banner con `%c`, el core y el sitio mezclan `log`/`warn`/`error`, y no hay filtro por nivel.
- El repo ya tiene paquetes de runtime (`jquery-spa-core`, `vanilla-spa-core`, `spa-loading-effect`) con ESM, JSDoc, tipos en `types/` y copia a `app/framework/`.
- El logger todavía no se consume. Esta unidad crea el paquete y sus tests; la integración y el no-op de producción son unidades posteriores.

## Decisión

Paquete aislado, sin dependencias, con API explícita:

```js
const log = createLogger({ scope, version, level, color, console });
log.banner(); log.section(title);
log.debug(...); log.info(...); log.success(...); log.warn(...); log.error(...);
```

- `level` es filtro de severidad; `color` es presentación. No se derivan uno del otro.
- `color: 'auto'` usa `%c` solo si existe `document` o `self`; en Node la salida es plana.
- La consola se inyecta (`console`), con `globalThis.console` por defecto.
- `createLogger` valida y devuelve un objeto congelado. Sin singleton, sin monkey-patch.
- Los argumentos van crudos a la consola. Nada de serializar objetos.
- `banner` y `section` se imprimen salvo `level: 'silent'`.

## Estructura

```text
packages/dev-logger/
├── package.json
├── src/
│   ├── index.js        # createLogger, validaciones y filtro
│   ├── levels.js       # tabla de niveles, severidad, color y método de consola
│   └── renderers.js    # banner, section y log en modo %c o plano
├── types/
│   ├── dev-logger.d.js # typedefs JSDoc para checkJs
│   └── dev-logger-package.d.ts # declaración del módulo público
└── test/
    └── dev-logger.test.js
```

## Pasos

1. Crear `packages/dev-logger/package.json` (`@antonydevtech/dev-logger`, `0.1.0`, `private`, ESM, `test: node --test`, sin dependencias).
2. Registrar `packages/dev-logger` en `pnpm-workspace.yaml`, `packages/dev-logger` en `jsconfig.json` y el test del paquete en el `test` de la raíz; actualizar `scriptsDoc`.
3. Implementar `src/levels.js`: tabla `debug/info/success/warn/error/silent`, mapa de métodos de consola y `resolveLevel`.
4. Implementar `src/renderers.js`: detección de navegador, render plano y render `%c`, con respaldo de `debug/warn/error` a `log`.
5. Implementar `src/index.js`: `createLogger` con validaciones, umbral de severidad, contexto de render y logger congelado.
6. Añadir `types/dev-logger.d.js` y `types/dev-logger-package.d.ts`.
7. Escribir `test/dev-logger.test.js` con consola falsa: validaciones, niveles, filtro, `silent`, banner, section, objetos crudos, modo color y respaldos.
8. Ejecutar `pnpm install`, los tests del paquete y `pnpm test`; comprobar que no hay monkey-patch ni imports al repo.
9. Documentar el paquete en `AGENTS.md` (lista de paquetes y comando de test).

## Verificación

| Comprobación | Esperado |
| --- | --- |
| `pnpm --filter @antonydevtech/dev-logger test` | Todos los tests pasan |
| `pnpm test` | API + `spa-server` + `dev-logger` pasan |
| `rg "console\\s*=" packages/dev-logger` | Sin coincidencias (no monkey-patch) |
| `rg "from ['\\\"].*(src|packages)/" packages/dev-logger/src` | Sin imports al repo |
| `node -e "import('./packages/dev-logger/src/index.js').then(...)"` | `createLogger` exportado y usable sin DOM |

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| CheckJs estricto de la raíz marca los typedefs nuevos | Tipos completos y referencias al inicio de cada JS |
| El render plano no coincide con el formato del navegador | Tests separados por modo (`color: true` y `color: false`) |
| La consola falsa no cubre `debug/warn/error` ausentes | Test dedicado con consola que solo expone `log` |
| El paquete se cuela en producción antes del no-op | Documentado como pendiente; no se integra en esta unidad |
