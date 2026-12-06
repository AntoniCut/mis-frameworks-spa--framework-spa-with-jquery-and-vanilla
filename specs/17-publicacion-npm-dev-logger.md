# SPEC 17 — Publicación de `@antonydevtech/dev-logger` en npm

> **Estado:** Implementada
> **Depende de:** SPEC 13 (`specs/13-dev-logger.md`), SPEC 14 (`specs/14-dev-logger-integracion-jquery.md`), SPEC 15 (`specs/15-dev-logger-integracion-vanilla-server-src.md`), SPEC 16 (`specs/16-dev-logger-no-op-produccion.md`)
> **Referencia:** `references/plan/17-publicacion-npm-dev-logger.md`
> **Fecha:** 2026-12-06
> **Objetivo:** Dejar `@antonydevtech/dev-logger` listo para su primera publicación en npm sin publicar: metadata, README, entrypoints, `pnpm pack` y `pnpm publish --dry-run`.

## Por qué existe

Las SPEC 13 a 16 crearon el logger, lo integraron en `jquery-spa-core`, `vanilla-spa-core`, `spa-server` y `src/`, y definieron el no-op de producción. El paquete sigue con `"private": true`, sin `files`, `publishConfig`, `repository` ni README. En ese estado `pnpm pack` podría colar tests y archivos del repo, y la ficha de npm saldría vacía.

Esta spec cierra la serie del logger: prepara la primera versión pública `0.1.0`, verifica el tarball y el dry-run, y deja la publicación real como decisión del usuario. No cambia el runtime, la API, los niveles, los renderers ni el no-op.

## Alcance

**Entra:**

- Quitar `"private": true` solo de `packages/dev-logger/package.json`.
- Mantener la versión `0.1.0` como primera versión pública.
- Agregar `author`, `files`, `publishConfig.access` y `repository` con `directory`.
- Mantener `exports` con `.` → `src/index.js`, `./global.js` → `src/global.js` y `./package.json`.
- Incluir `src/index.prod.js` en el tarball para el swap de `spa-build`, sin exponerlo como export público.
- Agregar `"private": true` al `package.json` raíz como guard para que `pnpm -r publish` no publique el monorepo.
- Crear `packages/dev-logger/README.md` con instalación, uso, opciones, métodos, puente global, producción y licencia.
- Documentar el estado publicable y los comandos de verificación en `AGENTS.md`.
- Verificar con `pnpm pack`, `tar -tzf`, `pnpm publish --dry-run` y los tests existentes.
- Crear esta spec, su plan y el ODD de la unidad.

**Fuera de alcance:**

- Ejecutar `npm publish` o `pnpm publish` real: requiere `npm login` y 2FA del usuario.
- Publicar `spa-server`, `spa-build`, `jquery-spa-core`, `vanilla-spa-core` o `spa-loading-effect`.
- Cambiar el runtime, la API, los niveles, los renderers, el no-op, el import map o el build.
- Agregar un campo `types` o reescribir las declaraciones de `types/`.
- Agregar `LICENSE`, `homepage`, `bugs`, `keywords`, Changesets o publicación desde CI.
- Reescribir el README raíz o el árbol de specs.
- Tocar `app/`, `dist/` o `src/markdown-shiki/`.

## Contrato

### Metadata del paquete

| Campo | Hoy | Publicado |
| --- | --- | --- |
| `name` | `@antonydevtech/dev-logger` | se queda |
| `version` | `0.1.0` | se queda |
| `description` | logger de desarrollo sin dependencias | se queda |
| `author` | ausente | `Antonio Francisco Cutillas García` |
| `private` | `true` | se quita |
| `type` | `module` | se queda |
| `exports` | `.`, `./global.js`, `./package.json` | se queda |
| `files` | ausente | `["src", "types"]` |
| `publishConfig.access` | ausente | `"public"` |
| `repository` | ausente | URL del monorepo + `directory: "packages/dev-logger"` |
| `scripts.test` | `node --test` | se queda |
| `engines.node` | `>=24.0.0` | se queda |
| `license` | `ISC` | se queda |
| README | ausente | se crea |

La versión `0.1.0` ya está fijada en la SPEC 13. No hay versiones publicadas del paquete, así que no hay conflicto. Si un tarball ya publicado sale mal, la corrección es `0.1.1`: una versión de npm no se puede reutilizar.

### Entrypoints publicados

| Export | Destino | Rol |
| --- | --- | --- |
| `.` | `./src/index.js` | Logger de desarrollo; entrypoint por defecto. |
| `./global.js` | `./src/global.js` | Puente que publica `globalThis.DevLogger` para scripts clásicos. |
| `./package.json` | `./package.json` | Metadatos para herramientas. |

- `src/index.prod.js` viaja en el tarball porque `spa-build` copia `src/**/*` y hace el swap de producción. No se agrega `./prod` ni se cambia el entrypoint por defecto.
- No se agrega `main` ni `module`: `exports` y `"type": "module"` alcanzan.
- No se agrega campo `types` en `0.1.0`; los `.d.ts` de `types/` se incluyen en el tarball pero no se anuncian como entrypoint de TypeScript.

### Qué entra en el tarball

| Entra | Se queda fuera |
| --- | --- |
| `package.json` | `test/` |
| `README.md` | `node_modules/` |
| `src/index.js` | `.env` y archivos del repo |
| `src/index.prod.js` | `app/` y `dist/` |
| `src/levels.js` | |
| `src/renderers.js` | |
| `src/global.js` | |
| `types/dev-logger.d.js` | |
| `types/dev-logger-package.d.ts` | |

`files: ["src", "types"]` limita el tarball a esas dos carpetas. npm siempre agrega `package.json` y `README.md`. El `test/` del paquete no viaja.

### README del paquete

`packages/dev-logger/README.md` es la página que muestra npmjs.com. Documenta, en este orden:

1. Qué es y qué exporta `createLogger`.
2. Instalación con `pnpm add @antonydevtech/dev-logger`.
3. Uso ESM con `scope` y `version`.
4. Opciones: `scope`, `version`, `level`, `color` y `console`.
5. Métodos: `banner`, `section`, `debug`, `info`, `success`, `warn` y `error`.
6. Navegador vs Node: `%c` con `color: 'auto'` y salida plana en Node.
7. Puente `global.js` para scripts clásicos.
8. Nota de producción: `src/index.prod.js` es el no-op del build, no un export público.
9. Licencia ISC.

### Guard de la raíz

El `package.json` raíz agrega `"private": true`. El monorepo no se publica. Los otros cuatro paquetes conservan `"private": true`; solo `dev-logger` queda publicable.

### Comandos de publicación

```bash
pnpm --filter @antonydevtech/dev-logger pack
pnpm --filter @antonydevtech/dev-logger publish --dry-run --access public
```

Con pnpm 11.28.12, `pnpm --filter ... pack` deja el `.tgz` en el directorio de trabajo (la raíz del repo), no dentro de `packages/dev-logger/`. La publicación real queda fuera de la spec:

```bash
npm login
npm whoami   # antonydevtech
pnpm --filter @antonydevtech/dev-logger publish --access public
```

## Plan de implementación

1. Crear la rama `chore/dev-logger-publicacion-npm` desde `main` limpio (`f39d472`), esta spec, el plan y el ODD.
2. Editar `packages/dev-logger/package.json`: quitar `private` y agregar `author`, `files`, `publishConfig` y `repository`.
3. Agregar `"private": true` al `package.json` raíz.
4. Crear `packages/dev-logger/README.md` y documentar el estado publicable en `AGENTS.md`.
5. Correr los tests, `pnpm pack`, revisar el tarball y ejecutar `pnpm publish --dry-run`.
6. Cerrar spec, plan y ODD con la verificación observada.

## Criterios de aceptación

- [x] `packages/dev-logger/package.json` no tiene `"private"` y conserva `0.1.0`.
- [x] El paquete declara `author`, `files`, `publishConfig.access` y `repository` con `directory`.
- [x] `exports` publica `.` → `src/index.js` y `./global.js` → `src/global.js`; no existe un export `./prod`.
- [x] `src/index.prod.js` sigue en `files` para el swap de `spa-build`.
- [x] `packages/dev-logger/README.md` documenta instalación, uso, opciones, métodos, puente global, producción y licencia.
- [x] El `package.json` raíz es `"private": true`.
- [x] Los otros cuatro paquetes conservan `"private": true`.
- [x] `pnpm --filter @antonydevtech/dev-logger pack` genera el tarball esperado.
- [x] El tarball contiene solo `package.json`, `README.md`, `src/` y `types/`; no contiene `test/` ni `node_modules/`.
- [x] El `package.json` dentro del tarball no tiene `private` ni protocolos `workspace:`/`catalog:`.
- [x] Un proyecto temporal instala el tarball e importa `.` y `./global.js` sin errores.
- [x] `pnpm --filter @antonydevtech/dev-logger publish --dry-run --access public` reporta `@antonydevtech/dev-logger@0.1.0`, apunta al registry y omite la publicación; el acceso público queda en `publishConfig` y en `--access public`.
- [x] `pnpm test` pasa.
- [x] `git diff --check` con `core.whitespace=cr-at-eol` queda limpio.
- [x] No se ejecuta una publicación real.

## Verificación

| Comando / comprobación | Resultado |
| --- | --- |
| `pnpm install --frozen-lockfile` | `Already up to date`; 8 proyectos del workspace (2026-12-06). |
| `pnpm --filter @antonydevtech/dev-logger test` | 20/20 (2026-12-06). |
| `pnpm test` | 40/40: API 11 + `spa-server` 4 + `spa-build` 5 + `dev-logger` 20 (2026-12-06). |
| `pnpm --filter @antonydevtech/dev-logger pack` | `@antonydevtech/dev-logger@0.1.0`; `.tgz` en la raíz del repo; 9 archivos (2026-12-06). |
| `tar -tzf antonydevtech-dev-logger-0.1.0.tgz` | `package.json`, `README.md`, `src/` (5 archivos) y `types/` (2 archivos); sin `test/` ni `node_modules/` (2026-12-06). |
| `tar -xOzf ... package/package.json` | Sin `private`; `0.1.0`; `files`, `publishConfig.access` y `repository.directory`; sin `workspace:`/`catalog:` (2026-12-06). |
| Instalación del tarball en un proyecto temporal | `npm install` agrega 1 paquete; `import '@antonydevtech/dev-logger'` devuelve `createLogger` y `import '@antonydevtech/dev-logger/global.js'` publica `globalThis.DevLogger.createLogger`: `logger: function function`, `global: function` (2026-12-06). |
| `pnpm --filter @antonydevtech/dev-logger publish --dry-run --access public --no-git-checks` | `📦 @antonydevtech/dev-logger@0.1.0 → https://registry.npmjs.org/`; `[WARN] Skip publishing @antonydevtech/dev-logger@0.1.0 (dry run)` (2026-12-06). |
| `git status --short` | Solo los archivos de la spec, el plan, el ODD, el README, `AGENTS.md`, la raíz y `packages/dev-logger/package.json`; el `.tgz` se borró (2026-12-06). |
| `git -c core.whitespace=cr-at-eol diff --check` | Limpio (2026-12-06). |
| Publicación real | No ejecutada; `npm whoami` responde 401 en este entorno (2026-12-06). |

## Decisiones

- **Sí:** publicar solo `@antonydevtech/dev-logger`; los otros paquetes siguen privados hasta sus propias specs.
- **Sí:** versión `0.1.0`; no hay versión publicada y deja margen antes de `1.0.0`.
- **Sí:** entrypoint de desarrollo en `.` y puente en `./global.js`.
- **Sí:** incluir `src/index.prod.js` en el tarball para el swap de `spa-build`, sin exportarlo.
- **Sí:** `files: ["src", "types"]`; el test no viaja.
- **Sí:** `publishConfig.access: "public"` porque el scope es `@antonydevtech`.
- **Sí:** `repository.directory` apunta a `packages/dev-logger`.
- **Sí:** guard `"private": true` en la raíz.
- **No:** publicar de verdad en esta spec.
- **No:** agregar `types`, `LICENSE`, `homepage`, `bugs` ni `keywords`.
- **No:** tocar el runtime, el no-op o el build.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El tarball incluye tests o archivos del repo | `files: ["src", "types"]` y revisión con `tar -tzf`. |
| `pnpm publish --dry-run` exige sesión npm en este entorno | Se registra el error; `pnpm pack` queda como verificación y el dry-run se repite después de `npm login`. |
| El árbol sucio bloquea el dry-run | Se usa `--no-git-checks` antes del commit; la publicación real se hace con el árbol limpio. |
| Quitar `private` permite un publish accidental | La raíz queda privada, los otros paquetes siguen privados y el comando usa `--filter`. |
| `src/index.prod.js` confunde como entrypoint público | El README y esta spec aclaran que es un artefacto del build. |
| `0.1.0` no se puede reutilizar después de publicar | El dry-run y el tarball se revisan antes; un error posterior se corrige con `0.1.1`. |

## Qué **no** entra en esta spec

- Publicar los otros cuatro paquetes.
- Ejecutar `npm publish` o `pnpm publish` real.
- Cambiar la API, los niveles, los renderers o el no-op.
- Agregar un campo `types` o reescribir `types/`.
- Agregar `LICENSE`, `homepage`, `bugs`, `keywords` o Changesets.
- Cambiar el import map, `spa-build`, `spa-server` o `src/`.
- Reescribir el README raíz.
