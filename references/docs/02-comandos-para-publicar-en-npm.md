# Comandos para publicar en npm

> **Estado:** Vigente
> **Fecha:** 2026-12-27
> **Objetivo:** Reunir los comandos para verificar y publicar en npm los seis paquetes publicables del monorepo: `@antonydevtech/dev-logger`, `@antonydevtech/jquery-spa-core`, `@antonydevtech/vanilla-spa-core`, `@antonydevtech/spa-loading-effect`, `@antonydevtech/spa-server` y `@antonydevtech/spa-build`.

## Antes de publicar

El procedimiento completo de tag, GitHub Release y verificación vive en `01-como-hacer-una-release.md`. Para publicar en npm, siempre desde `main` limpia y al día:

```bash
git switch main && git pull --ff-only
git status --short
npm whoami
pnpm test
```

- `pnpm publish` (sin `--no-git-checks`) exige `main` y el árbol limpio.
- El publish real pide `npm login` + 2FA y lo ejecuta el dueño.
- Si `npm view` devuelve 404 justo después del publish, esperá ~75 s y reintentá; no repitas el publish.
- Orden por dependencias del workspace: `dev-logger`, `jquery-spa-core`, `vanilla-spa-core`, `spa-loading-effect`, `spa-server`, `spa-build`.
- Los seis `package.json` declaran `"readmeFilename": "README.md"`. `pnpm publish` no lo envía por su cuenta: sin ese campo el registry guarda `readmeFilename: ""` y npmjs.com muestra *This package does not have a README* aunque el tarball traiga `README.md` (le pasó a `jquery-spa-core` `0.1.2`). No lo borres al editar la metadata; con el campo, la página del paquete tarda unos minutos en reflejar el README por la caché del registry y de la web.
- Versiones actuales en los `package.json` (2026-12-27), todas ya publicadas en npm: `dev-logger` `0.1.2`, `jquery-spa-core` `0.1.3`, `vanilla-spa-core` `0.1.0`, `spa-loading-effect` `0.1.1`, `spa-server` `0.1.0`, `spa-build` `0.1.0`. Para publicar una versión nueva: bump en `package.json` + `CHANGELOG.md` + `README.md` (si aplica), mergear en `main` limpia y actualizar las líneas `npm view` a la versión nueva.

## Comandos por paquete

### `@antonydevtech/dev-logger` (actual: `0.1.2`)

```bash
pnpm --filter @antonydevtech/dev-logger test
pnpm --filter @antonydevtech/dev-logger publish --dry-run --access public
pnpm --filter @antonydevtech/dev-logger publish --access public

npm view @antonydevtech/dev-logger@0.1.2 version
npm view @antonydevtech/dev-logger versions --json
npm view @antonydevtech/dev-logger dist-tags --json
```

### `@antonydevtech/jquery-spa-core` (actual: `0.1.3`)

```bash
pnpm --filter @antonydevtech/jquery-spa-core test
pnpm --filter @antonydevtech/jquery-spa-core publish --dry-run --access public
pnpm --filter @antonydevtech/jquery-spa-core publish --access public

npm view @antonydevtech/jquery-spa-core@0.1.3 version
npm view @antonydevtech/jquery-spa-core versions --json
npm view @antonydevtech/jquery-spa-core dist-tags --json
```

### `@antonydevtech/vanilla-spa-core` (actual: `0.1.0`)

```bash
pnpm --filter @antonydevtech/vanilla-spa-core test
pnpm --filter @antonydevtech/vanilla-spa-core publish --dry-run --access public
pnpm --filter @antonydevtech/vanilla-spa-core publish --access public

npm view @antonydevtech/vanilla-spa-core@0.1.0 version
npm view @antonydevtech/vanilla-spa-core versions --json
npm view @antonydevtech/vanilla-spa-core dist-tags --json
```

### `@antonydevtech/spa-loading-effect` (actual: `0.1.1`)

```bash
pnpm --filter @antonydevtech/spa-loading-effect test
pnpm --filter @antonydevtech/spa-loading-effect publish --dry-run --access public
pnpm --filter @antonydevtech/spa-loading-effect publish --access public

npm view @antonydevtech/spa-loading-effect@0.1.1 version
npm view @antonydevtech/spa-loading-effect versions --json
npm view @antonydevtech/spa-loading-effect dist-tags --json
```

### `@antonydevtech/spa-server` (actual: `0.1.0`)

```bash
pnpm --filter @antonydevtech/spa-server test
pnpm --filter @antonydevtech/spa-server publish --dry-run --access public
pnpm --filter @antonydevtech/spa-server publish --access public

npm view @antonydevtech/spa-server@0.1.0 version
npm view @antonydevtech/spa-server versions --json
npm view @antonydevtech/spa-server dist-tags --json
```

### `@antonydevtech/spa-build` (actual: `0.1.0`)

```bash
pnpm --filter @antonydevtech/spa-build test
pnpm --filter @antonydevtech/spa-build publish --dry-run --access public
pnpm --filter @antonydevtech/spa-build publish --access public

npm view @antonydevtech/spa-build@0.1.0 version
npm view @antonydevtech/spa-build versions --json
npm view @antonydevtech/spa-build dist-tags --json
```
