# Cómo hacer una release

> **Estado:** Vigente
> **Fecha:** 2026-12-13
> **Objetivo:** Documentar el procedimiento completo para publicar una release de un paquete de este monorepo en GitHub: el orden de las operaciones, las verificaciones y las trampas que ya aparecieron en la práctica. Cubre desde la publicación en npm hasta el release, porque el tag sólo puede marcar un contenido que ya está en el registry.

## Qué es una release (y qué no)

Una release de GitHub es **un tag, unas notas y assets opcionales**. Nada más.

- **No publica en npm.** Publicar y releasear son operaciones independientes. Este documento asume que el paquete ya está publicado en el registry.
- **No crea una versión.** La versión vive en `package.json` y ya salió a npm. El tag sólo marca **en qué commit** está ese contenido.
- **No lleva binarios adjuntos.** El artefacto autoritativo está en npm, con su `dist.integrity` publicado.

## Convención de tags

| Cuándo | Tag | Qué marca |
| --- | --- | --- |
| Se publica un paquete en npm | `<paquete>@<X.Y.Z>` | el commit cuyo contenido está en el registry |
| Se despliega el demo al VPS | `site@<YYYY.MM.DD>` | el commit que está en producción |
| Nunca | `v<X.Y.Z>` suelto | nada: no dice a qué paquete pertenece |

Con seis paquetes de versiones independientes, un tag suelto se vuelve ambiguo apenas hay más de uno publicado. El `@` deja el alcance explícito.

Usar siempre **tag anotado** (`git tag -a`): guarda autor, fecha y mensaje, y es el que GitHub muestra en la página del release.

## Requisitos antes de taggear

- El paquete está publicado y `npm view <paquete>@<version>` responde.
- `packages/<paquete>/CHANGELOG.md` tiene la entrada de esa versión. Es la fuente de las notas.
- `packages/<paquete>/LICENSE` existe. npm lo incluye en el tarball aunque `files` no lo nombre.
- `main` está limpia y al día con `origin/main`.
- `pnpm test` verde: la suite del paquete y la del repo. Publicar un paquete roto no se arregla con otra versión, porque la publicada es inmutable.
- El árbol del commit a etiquetar contiene la versión publicada. Es el control que cierra el círculo:

```bash
git show <commit>:packages/<paquete>/package.json | grep '"version"'
```

Si dice otra versión, el tag afirmaría algo que el registry no tiene.

Si falta alguno de los tres primeros, el release se puede hacer igual, pero las notas quedan sin fuente y el paquete publicado queda sin licencia hasta la versión siguiente.

### Si el paquete no aparece publicado

Si `npm view <paquete>@<version>` no responde, hay dos causas y se distinguen con un comando.

**1. El registry todavía está procesando.** Después de un publish exitoso npm imprime *"Your package is being processed and may take a few minutes"*, y `npm view` sigue devolviendo 404 alrededor de un minuto aunque la página web ya muestre la versión. **No repitas el publish** mientras esperás: choca con la versión en proceso. Esperá y volvé a consultar.

**2. No estás autenticado.** Si `npm publish` falló con `E404 Not Found - PUT`, el problema no es el paquete: npm devuelve 404 en lugar de 401/403 a un `PUT` sin credencial válida, para no revelar si el paquete existe.

```bash
npm whoami      # un 401 acá es concluyente: estás deslogueado
npm login       # flujo web con 2FA; el token caduca y hay que renovarlo
npm whoami      # ahora tiene que imprimir tu usuario
```

Un `PUT` rechazado **no deja rastro**: la versión sigue libre y se puede publicar después sin cambiar nada.

## Paso 0 — publicar en npm

El release supone que la versión ya está en el registry. Publicar es el paso previo y tiene sus propias guardas. Los comandos por paquete y las verificaciones npm están en `references/docs/02-comandos-para-publicar-en-npm.md`.

```bash
git switch main && git pull --ff-only
git status --short                     # tiene que estar vacío

pnpm --filter <paquete> publish --dry-run --access public
pnpm --filter <paquete> publish --access public
```

**pnpm exige `main` y el árbol limpio.** El dry-run desde una rama de trabajo aborta con `ERR_PNPM_GIT_NOT_CORRECT_BRANCH`, y con cambios sin commitear con `ERR_PNPM_GIT_UNCLEAN`: en los dos casos no llega a imprimir destino ni metadata. `--no-git-checks` desactiva la guarda y **no publica nada**, así que sirve para ver el destino mientras se trabaja, pero la verificación que vale es sobre `main` limpia. Para la versión real, `npm login` y 2FA son del dueño.

**El commit que se publica puede no ser el del merge de la PR de release.** Caso real de `jquery-spa-core@0.1.0`: las `keywords` entraron en una PR posterior al merge que cerraba la spec, y son las que están en el registry. Por eso el tag se busca **después** de publicar, no antes.

**Un nombre de paquete nuevo no se publica directo.** npm crea una versión de retención `0.0.0-stage` (*"Temporary package placeholder for staged publishing"*) y deja la versión real en revisión. Se verifica con `npm view <paquete> versions --json`, y el tiempo depende del peso: `dev-logger` (28 KB) tardó 1,3 minutos; `jquery-spa-core` (431 archivos, 4 MB, con vendors minificados) entre 6 y 7. **No llega ningún mail**: no está documentado y el único aviso es el registry.

**`pnpm pack` escribe el `.tgz` en el directorio actual**, no en el del paquete. Si se usa para auditar el tarball, hay que sacarlo del repo antes de commitear:

```bash
pnpm --filter <paquete> pack --pack-destination /tmp
```

## Paso 1 — taggear el commit publicado

El tag va sobre **el commit cuyo contenido está en npm**, no sobre el último commit de `main`.

```bash
git switch main && git pull --ff-only
git log --oneline -5                          # ubicar el commit publicado
git tag -a <paquete>@<version> <sha> -m "<paquete> <version>"
```

Ejemplo real:

```bash
git tag -a dev-logger@0.1.0 de19889 -m "Primera publicación de @antonydevtech/dev-logger"
```

**El orden importa.** Si después de publicar agregás archivos (una licencia, un changelog) y commiteás, el tag tiene que seguir en el commit viejo. Un tag sobre el commit nuevo afirmaría que lo publicado incluye archivos que el registry no tiene. El tag marca lo que se publicó, no lo que te gustaría haber publicado.

Verificación:

```bash
git tag -n                        # mensaje del tag
git log --oneline -1 <tag>        # a qué commit apunta
```

## Paso 2 — pushear el tag

```bash
git push origin <paquete>@<version>
```

**`git push` no empuja tags.** Viajan sólo cuando los nombrás. Es el error más común de todo el procedimiento: se pushea, no aparece nada en GitHub, y el selector de tags del formulario de release sale vacío.

Verificación, leída del servidor:

```bash
git ls-remote --tags origin | grep <paquete>
```

Un tag anotado aparece **dos veces**:

```
803a192d651353c8ca182656b5827f3fe7c38129        refs/tags/dev-logger@0.1.0
de1988989a6741aaa678d99fdcabc8e55fba93d3        refs/tags/dev-logger@0.1.0^{}
```

La primera línea es el objeto tag (autor, fecha, mensaje; tiene su propio SHA). La segunda, con `^{}`, es la versión pelada (*peeled*): el commit real. Ese es el que importa.

## Paso 3 — crear el release

### Opción A: consola

Con las notas en un archivo Markdown:

```bash
gh release create <paquete>@<version> \
  --title "<paquete> <version>" \
  --notes-file <ruta>/notas.md
```

Salida esperada: la URL del release.

### Opción B: página web

`https://github.com/<owner>/<repo>/releases/new`

1. En **Choose a tag**, **elegir el tag existente de la lista**. No escribirlo a mano.
2. **Release title**: `<paquete> <version>`.
3. **Describe this release**: pegar las notas. Ignorar *Generate release notes*: sin un release anterior del que partir, arma las notas con toda la historia del repo.
4. **Attach binaries**: vacío.
5. **Set as the latest release**: tildado si es la versión vigente. La casilla sólo aparece cuando ya hay otros releases; con uno solo, se marca *Latest* automáticamente.
6. **Publish release**, o **Save draft** para revisarlo antes.

**La trampa del selector de tags.** Si el nombre se escribe en vez de elegirse, GitHub ofrece crear un tag nuevo desde la rama seleccionada (`main`), y el release termina apuntando a un commit distinto del publicado. Antes de publicar, el formulario tiene que mostrar el tilde verde y la leyenda **Existing tag**.

## Paso 4 — verificar

```bash
gh release list                     # debe mostrar la etiqueta "Latest"
gh release view <tag> --json tagName,isDraft,isPrerelease,targetCommitish,publishedAt
git log --oneline -1 <tag>          # el commit publicado
```

- `isLatest` no es un campo válido de `--json`; la etiqueta se lee en `gh release list`.
- `targetCommitish` puede decir `main` porque GitHub guarda la rama que estaba seleccionada, pero sólo la usa si tiene que **crear** el tag. Con un tag existente manda el tag: la verdad la da `git log -1 <tag>`.

## Trampas conocidas

| Trampa | Qué pasa | Cómo evitarla |
| --- | --- | --- |
| `git push` sin nombrar el tag | El tag no llega a GitHub | `git push origin <tag>` |
| Taggear el commit nuevo en vez del publicado | El release afirma algo que el registry no tiene | Taggear antes de commitear correcciones |
| Escribir el tag a mano en el formulario web | GitHub ofrece crearlo desde la rama actual y apunta a otro commit | Elegirlo de la lista y confirmar "Existing tag" |
| `git branch -d` después de un squash merge | Se niega: el squash crea otro commit y la rama no es ancestro | Verificar `git diff --stat main <rama>` vacío y usar `-D` |
| Adjuntar el `.tgz` como asset | Dos copias del artefacto que pueden divergir | Enlazar a npm en las notas |
| Publicar para probar | Quema una versión, que no se puede reutilizar | `npm pack` y `pnpm add ./archivo.tgz` en un proyecto de prueba |
| Deprecar o despublicar `0.0.0-stage` | Es el placeholder del flujo de publicación con aprobación en dos pasos, no una versión propia | Ignorarlo |
| `npm publish` falla con `E404` en el `PUT` | No es el paquete: es la credencial vencida (npm devuelve 404 en vez de 401/403) | `npm whoami` primero; si da 401, `npm login` |
| Repetir el publish porque `npm view` todavía da 404 | Choca con la versión que el registry está procesando | Esperar ~75 s; el publish exitoso ya avisó "being processed" |
| Falta `readmeFilename` en el `package.json` | npmjs.com muestra *This package does not have a README* aunque el tarball traiga `README.md`: `pnpm publish` envía `readme` y no `readmeFilename`, y el registry guarda `readmeFilename: ""` | Declarar `"readmeFilename": "README.md"` en el manifiesto antes de publicar; la versión publicada es inmutable y hay que bumpear (le pasó a `jquery-spa-core` `0.1.2`, corregido en `0.1.3`) |
| Dry-run desde una rama de trabajo | `ERR_PNPM_GIT_NOT_CORRECT_BRANCH`: aborta antes de mostrar destino | Publicar y verificar desde `main`; `--no-git-checks` sólo para mirar |
| Dry-run con cambios sin commitear | `ERR_PNPM_GIT_UNCLEAN`: mismo efecto | Commitear o stash antes; el dry-run no es la excepción |
| `pnpm pack` | Deja el `.tgz` en la raíz del repo y aparece como archivo sin trackear | `--pack-destination /tmp` o moverlo antes de commitear |
| Esperar un mail por el `0.0.0-stage` | No llega: npm no lo documenta | Verificar con `npm view <paquete> versions --json` |
| Varias releases de paquetes distintos | El release más nuevo se queda con el badge *Latest* y se lo saca al anterior | Es el default de GitHub; `gh release edit <tag> --latest=false` si se quiere fijar otro |

## Obtener el código de una versión publicada

| Quiero | Cómo |
| --- | --- |
| El paquete exacto publicado | `npm pack <paquete>@<version>` y `tar -xzf` |
| Sólo el tarball | `npm view <paquete>@<version> dist.tarball` |
| Leer un archivo sin instalar | `https://unpkg.com/<paquete>@<version>/<ruta>` |
| Ver el árbol publicado | pestaña *Code* de la página de npm |
| El repo completo en ese commit | los assets *Source code* del release |
| Mi árbol en ese tag | `git worktree add /tmp/<carpeta> <tag>` |

**Los assets del release no son el paquete.** Para `dev-logger@0.1.0`, los *Source code* de GitHub traen 1052 archivos y **8** `package.json` (raíz, `api/` y los seis paquetes); el tarball de npm trae 9 archivos y 1 manifiesto.

**Desde la página de npm no se puede descargar el paquete.** La pestaña *Code* es un lector: no hay botón de descarga ni enlace *raw*.

## Por qué no hay carpetas por versión

Se evaluó `packages/<paquete>/v-0.1.0/`, `v-0.1.1/`, … con una copia completa por versión. Se descartó:

- **Una carpeta con nombre de versión es mutable.** El nombre afirma "esto es lo que está en npm" y nada lo garantiza. npm y git sí son inmutables.
- **No puede coincidir byte a byte.** npm normaliza el manifiesto al publicar (indentado, orden de campos, sin salto de línea final) y excluye lo que `files` no lista. El `package.json` del tarball publicado difiere del del repo.
- **Rompe las rutas fijas del build:** `spa.config.js` (`devLogger: 'packages/dev-logger/src'`), `pnpm-workspace.yaml`, `jsconfig.json` y `packages/spa-build/src/build-paths.js`.
- **Duplica todo en cada versión**, y un fix de ocho líneas aparece como un árbol entero en el diff.

El archivo por versiones ya existe: **git para el desarrollo, el registry para los bytes publicados.**

## Después de la release

- El tag y el release no cambian aunque `main` avance. Eso es correcto.
- Borrar la rama de trabajo no afecta al tag: el objeto tag mantiene vivo el commit.
- `delete_branch_on_merge` está desactivado en este repo, así que las ramas se borran a mano:

```bash
git branch -D <rama>
git push origin --delete <rama>
git fetch --prune
```

## Referencias

- `AGENTS.md` — convenciones del repositorio y forma de trabajo.
- `references/docs/02-comandos-para-publicar-en-npm.md` — comandos de test, dry-run, publish y verificación npm de los seis paquetes.
- `references/arquitectura/01-publicacion-npm-y-starter.md` — publicación de los paquetes y starter.
- `specs/17-publicacion-npm-dev-logger.md` — preparación de la primera publicación de `dev-logger`.
- `specs/18-caracterizacion-jquery-spa-core.md` — suite de caracterización previa a publicar.
- `specs/19-publicacion-jquery-spa-core.md` — publicación de un paquete con vendors, jQuery y jQuery UI.
- `specs/20-publicacion-vanilla-spa-core.md` — publicación del motor vanilla, sin vendors.
- `packages/dev-logger/CHANGELOG.md` — modelo de changelog por paquete.
