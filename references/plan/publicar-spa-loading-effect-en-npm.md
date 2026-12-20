# Publicar `@antonydevtech/spa-loading-effect`

> Estado: **ejecutada por la SPEC 21** (`specs/21-publicacion-spa-loading-effect.md`, rama `feat/spa-loading-effect-publicacion-npm`, 2026-12-20). Guía histórica de la primera publicación: el paquete ya está en `0.1.0` con la metadata aplicada.
> Fecha: 2026-11-29
> Usuario npm: `antonydevtech`. El scope publicado es `@antonydevtech`.
> Alcance: solo este paquete. El demo local sigue resolviendo `workspace:*`.

## Deltas de la SPEC 21

La SPEC 21 ejecutó esta guía con tres cambios respecto de lo escrito acá:

1. El paso 1 (cuenta, email, 2FA) ya estaba hecho: se completó con `dev-logger`, `jquery-spa-core` y `vanilla-spa-core`.
2. El paquete **sí tiene dependencia de runtime**: `@antonydevtech/dev-logger` (`workspace:*`, que pnpm reescribe a `0.1.1` en el tarball), porque la SPEC 21 migró los siete `console.*`.
3. Antes de publicar se agregó la suite de caracterización: `test/` con `node --test` y `jsdom` como `devDependency`, script `test` en el paquete y filtro nuevo en el `pnpm test` de la raíz.

Primera publicación del monorepo. Un solo export ESM de navegador, `effectLoadingPage()`; desde la SPEC 21 depende de `@antonydevtech/dev-logger`.

El paquete se desarrolla en este repo, en `packages/spa-loading-effect/`. npm no pide un proyecto aparte. `repository.url` es este monorepo y `repository.directory` marca la carpeta del paquete.

La URL canónica en GitHub, a 2026-11-29 10:59, es `https://github.com/AntoniCut/mis-frameworks-spa--framework-spa-with-jquery-and-vanilla`. El remoto local sigue en `jquery-spa-with-method-load-from-jquery-v5`. GitHub también redirige `framework-spa-with-jquery-and-vanilla`. En el `package.json` va la URL canónica. git no reescribe `.git/config` cuando el repo cambia de nombre.

## Camino corto

1. Crear la cuenta `antonydevtech` en npmjs.com, verificar el email y activar 2FA.
2. El `name` ya es `@antonydevtech/spa-loading-effect`. Quitar `"private": true`, subir la versión a `0.1.0` y añadir `files`, `publishConfig` y `repository`.
3. Añadir `packages/spa-loading-effect/README.md` (es la página que ve npmjs.com).
4. `pnpm pack` y revisar el `.tgz`.
5. `pnpm publish --dry-run` y, si el listado es el esperado, `pnpm publish --access public`.

## Estado actual

| Campo | Hoy | Para publicar |
| --- | --- | --- |
| `name` | `@antonydevtech/spa-loading-effect` | `@antonydevtech/spa-loading-effect` |
| `version` | `0.0.0` | `0.1.0` |
| `private` | `true` | quitar la clave |
| `exports` | `"."` y `"./effect-loading-page.js"` → `src/effect-loading-page.js` | se queda |
| `files` | ausente | `["src", "types", "README.md", "LICENSE"]` |
| `publishConfig.access` | ausente | `"public"` |
| `repository` | ausente | el repo de GitHub, directorio del paquete |
| `README` | no existe | crearlo en el paquete |
| `LICENSE` | no existe | ISC 2026, como `vanilla-spa-core` |
| dependencias | ninguna | `@antonydevtech/dev-logger` (SPEC 21) |

`engines.node` queda `>=24.0.0`, igual que la raíz. El efecto corre en el navegador; ese campo no lo ejecuta en Node.

## 1. Alta de la cuenta

El usuario es `antonydevtech`, sin `@`. El `@` lo añade npm al publicar: el paquete queda `@antonydevtech/spa-loading-effect`. Con ese usuario no hace falta una organización. El 2026-11-29 la ficha `https://www.npmjs.com/~antonydevtech` respondió 404.

1. Abrir [https://www.npmjs.com/signup](https://www.npmjs.com/signup).
2. Username: `antonydevtech`. Minúsculas. npm admite letras, números y guiones.
3. Email. npm lo escribe en los metadatos del paquete y cualquiera que lo descargue puede verlo. Se puede cambiar después en [https://www.npmjs.com/email-edit](https://www.npmjs.com/email-edit). Las versiones ya publicadas conservan el email de ese momento.
4. Password. El formulario muestra las reglas.
5. Aceptar el acuerdo de usuario y la política de privacidad.
6. Create An Account.
7. Abrir el correo y verificar la cuenta. Sin eso, npm no deja publicar.

```bash
npm login
npm whoami
```

`npm login` pide usuario, contraseña y email. `npm whoami` tiene que imprimir `antonydevtech`. Si el usuario se escribe mal en el login, npm puede crear otra cuenta con ese nombre mal escrito.

Activar 2FA con una llave de seguridad. Publicar exige 2FA, o un token granular con bypass, y npm está restringiendo esos tokens. `npm profile enable-2fa` ya no da de alta un código de app: el registro responde 404 y pide una security key.

1. Abrir [https://www.npmjs.com/settings/antonydevtech/tfa](https://www.npmjs.com/settings/antonydevtech/tfa).
2. Enable 2FA. Confirmar la contraseña de la cuenta.
3. Elegir security key y ponerle un nombre. El navegador pide una passkey: la de esta máquina, el teléfono o una llave USB.
4. Copiar los códigos de recuperación a un gestor de contraseñas, fuera del repo. Cada código vale una vez. Entrar con uno deja la cuenta 72 horas sin poder publicar.

No hace falta `.npmrc` en el repo. El login vive en `~/.npmrc` de la máquina.

## 2. Ajustes en `packages/spa-loading-effect/package.json`

Una versión publicada no se puede volver a subir. `0.1.0` deja margen para romper el API antes de un `1.0.0`. Si el primer tarball sale mal, la corrección es `0.1.1`. `npm deprecate` retira una versión del registro; no libera el número.

El `name` ya es `@antonydevtech/spa-loading-effect`. npm publica el valor de `name`, y ese scope es el de la cuenta `antonydevtech`.

La dependencia `"@antonydevtech/spa-loading-effect"` de la raíz y los import maps del demo ya usan el mismo nombre. La cuenta se puede crear antes de quitar `"private"`.

Quitar `"private": true`. Con esa clave, `pnpm publish` se niega.

Añadir:

```json
"name": "@antonydevtech/spa-loading-effect",
"version": "0.1.0",
"author": "Antonio Francisco Cutillas García",
"files": ["src", "types", "README.md", "LICENSE"],
"repository": {
    "type": "git",
    "url": "git+https://github.com/AntoniCut/mis-frameworks-spa--framework-spa-with-jquery-and-vanilla.git",
    "directory": "packages/spa-loading-effect"
},
"publishConfig": {
    "access": "public"
}
```

`files` limita el tarball a `src/`, `types/`, `README.md` y `LICENSE`. Sin ese campo, npm empaqueta todo lo que no ignore. El límite evita colar un `.env`, un `desktop.ini` o un test el día que aparezcan.

`publishConfig.access` deja el paquete público. Un scope sin `access: public` se publica como restringido y exige plan de pago.

`exports` ya apunta al fuente. No hace falta un build para este paquete.

## 3. README del paquete

npmjs.com muestra `packages/spa-loading-effect/README.md`. Sin ese archivo la ficha sale vacía.

El README tiene que decir, en este orden:

1. Qué exporta: `effectLoadingPage()` desde `@antonydevtech/spa-loading-effect`.
2. Qué tiene que existir en la página: `#loader`, `#layout`, y `window.__spaFirstRouteLoaded` cuando la primera ruta termina.
3. Qué no viaja en el paquete: el CSS. Las clases `fade-out` (loader) y `fade-in` (layout) las pone el JS; las reglas están en el demo (`src/scss/components/layout/_loader.scss` y `_layout.scss`).

## 4. Qué entra en el tarball

| Entra | Se queda en el demo |
| --- | --- |
| `src/effect-loading-page.js` | HTML de `#loader` y `#layout` |
| `types/` | SCSS de `.fade-out` y `.fade-in` |
| `package.json` y el README | copia Gulp a `app/framework/spa-loading-effect/` |

El import del demo sigue siendo el del import map, `./app/framework/spa-loading-effect/effect-loading-page.js`. Publicar en npm no cambia `pnpm dev` ni `pnpm refresh`.

Quien instale el paquete desde npm importa el módulo ESM. El CSS y los dos nodos los pone el sitio que lo consume.

`types/spa-loading-effect-package.d.ts` es un `declare module` para el `checkJs` de este repo. No hay campo `"types"` en el `package.json`, así que TypeScript no lo carga solo al instalar. La primera publicación entrega el JS. Los tipos de consumidor quedan para una versión posterior.

## 5. Revisar el tarball

Desde la raíz del repo:

```bash
pnpm --filter @antonydevtech/spa-loading-effect pack
tar -tzf antonydevtech-spa-loading-effect-0.1.0.tgz
```

`pnpm --filter … pack` deja el `.tgz` en la raíz del repo (el cwd desde donde se corre), no en la carpeta del paquete.

El listado esperado, bajo `package/`:

- `package.json`
- `README.md`
- `src/effect-loading-page.js`
- `types/spa-loading-effect.d.js`
- `types/spa-loading-effect-package.d.ts`
- `types/spa-route-loaded-options.d.js`

Si aparece `.env`, `desktop.ini`, `node_modules` o un test, ajustar `files` y repetir el pack. Borrar el `.tgz` después de revisarlo; no se versiona.

## 6. Ensayo y publicación

El árbol git tiene que estar limpio en los archivos de este paquete. Si no, `pnpm publish` se detiene. El commit de `0.1.0` va antes del publish.

```bash
pnpm --filter @antonydevtech/spa-loading-effect publish --dry-run --access public
```

El dry-run imprime la versión, el acceso `public` y la lista de archivos. No sube nada.

```bash
pnpm --filter @antonydevtech/spa-loading-effect publish --access public
```

npm pide la passkey. Al terminar, la ficha es:

`https://www.npmjs.com/package/@antonydevtech/spa-loading-effect`

Comprobar en otra carpeta, fuera de este repo:

```bash
npm view @antonydevtech/spa-loading-effect version
```

Tiene que imprimir `0.1.0`.

No uses `pnpm -r publish`. Publicaría el resto de paquetes, y todos siguen en `"private": true` a propósito.

## 7. Este repo después del publish

La raíz declara `"@antonydevtech/spa-loading-effect": "workspace:*"`. pnpm sigue usando `packages/spa-loading-effect`, no la copia del registro. El `name` del paquete, esa dependencia y los import maps ya coinciden. Si divergen, `pnpm install` deja de resolver el workspace.

El demo no pasa a descargar el paquete de npm. Gulp sigue copiando `packages/spa-loading-effect/src` a `app/framework/spa-loading-effect/`.

## Checklist

- [x] Cuenta `antonydevtech` creada y email verificado
- [x] `npm whoami` imprime `antonydevtech`
- [x] 2FA con security key en https://www.npmjs.com/settings/antonydevtech/tfa
- [x] `name` es `@antonydevtech/spa-loading-effect`
- [x] `"private"` fuera del `package.json` del paquete
- [x] versión `0.1.0`
- [x] `files`, `publishConfig.access` y `repository` presentes
- [x] README del paquete con el export, el DOM y la nota del CSS
- [x] `tar -tzf` solo muestra `package.json`, README, LICENSE, `src/` y `types/`
- [x] dry-run revisado
- [ ] `npm view` devuelve `0.1.0` — queda para cuando el dueño corra el publish

## Siguiente

El siguiente paquete a publicar es uno que tampoco dependa de otro paquete de este workspace, con el mismo scope `@antonydevtech`. `jquery-spa-core` espera: jQuery como `peerDependency` y la ruta de themes de jQuery UI no sirve tal cual fuera de este demo.
