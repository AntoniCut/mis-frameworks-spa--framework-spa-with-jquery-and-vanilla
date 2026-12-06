# Plan — Publicación de `@antonydevtech/dev-logger` en npm

> Estado: implementado (2026-12-06)
> Spec: `specs/17-publicacion-npm-dev-logger.md`
> Rama: `chore/dev-logger-publicacion-npm`

## Contexto

- Las SPEC 13 a 16 crearon el logger, lo integraron en los motores, `spa-server` y `src/`, y definieron el no-op de producción.
- `packages/dev-logger/` sigue con `"private": true`, `0.1.0`, sin `files`, `publishConfig`, `repository` ni README.
- `npm view @antonydevtech/dev-logger` responde 404: no hay versión publicada.
- `npm whoami` responde 401 en este entorno: la publicación real necesita `npm login` y 2FA.
- El alcance aprobado es solo `@antonydevtech/dev-logger`; el resto de paquetes sigue privado.

## Decisión

- Quitar `"private": true` solo al logger y agregar `author`, `files`, `publishConfig.access` y `repository`.
- Mantener `0.1.0` como primera versión pública.
- Publicar `.` → `src/index.js` y `./global.js` → `src/global.js`; no agregar `./prod`.
- Incluir `src/index.prod.js` en `files` porque `spa-build` lo usa para el swap de producción.
- `files: ["src", "types"]`; el test queda fuera del tarball.
- No agregar campo `types` en `0.1.0`.
- Agregar `"private": true` a la raíz como guard.
- Crear el README del paquete y documentar el estado publicable en `AGENTS.md`.
- Verificar con `pnpm pack`, `tar -tzf` y `pnpm publish --dry-run`; no publicar.

## Estructura

```text
specs/17-publicacion-npm-dev-logger.md
references/plan/17-publicacion-npm-dev-logger.md
odd/tasks/17-publicacion-npm-dev-logger.md

packages/dev-logger/package.json
packages/dev-logger/README.md

package.json
AGENTS.md
```

## Pasos

1. Crear la rama `chore/dev-logger-publicacion-npm` desde `main` limpio (`f39d472`), la spec, este plan y el ODD.
2. Editar `packages/dev-logger/package.json`.
3. Agregar `"private": true` al `package.json` raíz.
4. Crear `packages/dev-logger/README.md`.
5. Documentar en `AGENTS.md` el paquete publicable y los comandos de verificación.
6. Correr tests, `pnpm pack`, revisar el tarball y ejecutar el dry-run.
7. Cerrar spec, plan y ODD.

## Verificación

| Comprobación | Resultado |
| --- | --- |
| `pnpm install --frozen-lockfile` | `Already up to date`; 8 proyectos (2026-12-06) |
| `pnpm --filter @antonydevtech/dev-logger test` | 20/20 (2026-12-06) |
| `pnpm test` | 40/40 (2026-12-06) |
| `pnpm --filter @antonydevtech/dev-logger pack` | `antonydevtech-dev-logger-0.1.0.tgz` en la raíz; 9 archivos (2026-12-06) |
| `tar -tzf` | Solo `package.json`, README, `src/` y `types/` (2026-12-06) |
| `package.json` del tarball | Sin `private` ni `workspace:`/`catalog:` (2026-12-06) |
| Instalación del tarball en un proyecto temporal | `createLogger` y `globalThis.DevLogger.createLogger` disponibles (2026-12-06) |
| `pnpm --filter @antonydevtech/dev-logger publish --dry-run --access public --no-git-checks` | `@antonydevtech/dev-logger@0.1.0`; `Skip publishing ... (dry run)` (2026-12-06) |
| `git -c core.whitespace=cr-at-eol diff --check` | Limpio (2026-12-06) |

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El dry-run exige sesión npm | Se registra el error y se usa `pnpm pack`; el dry-run queda para después de `npm login` |
| El árbol sucio bloquea el publish | `--no-git-checks` para el ensayo; la publicación real va con el árbol limpio |
| El tarball se cuela en un commit | Se borra después de revisarlo y `files` no lo incluye |
| Se publica un paquete incompleto | Revisión del listado y del `package.json` interno antes del publish |
| Quitar `private` habilita un publish accidental | Raíz y otros paquetes siguen privados; el comando usa `--filter` |
