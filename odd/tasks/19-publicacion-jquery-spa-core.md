# ODD — SPEC 19 Publicación de `@antonydevtech/jquery-spa-core@0.1.0`

Objetivo, alcance y criterios: `specs/19-publicacion-jquery-spa-core.md` (fuente de verdad, no se copia aquí).
Plan: `references/plan/19-publicacion-jquery-spa-core.md`.
Rama: `feat/jquery-spa-core-publicacion-npm`. Entrega: el usuario revisa y commitea; **la publicación la ejecuta el usuario**. Verificación: `pnpm test`, `pnpm refresh` con ambos motores, `pnpm build`, `pnpm pack`, `tar -tzf`, `publish --dry-run` e instalación del tarball en un proyecto temporal fuera del repo.

## Specs

- S1 — Generación v6: `git mv` de `v5/` a `v6/`, `@version 6.0.0`, `import` de `start.js`, `.d.ts` del plugin, tests de la SPEC 18 reapuntados y docs.
- S2 — Autolocalización: los dos min clásicos y `pathThemes` derivados de `import.meta.url`, con `settings.pathThemes` y `settings.assetsBase` como overrides; cero referencias a `app/framework/jquery-spa-core` en `src/`.
- S3 — Un solo jQuery: `4.1.0` en vendor ESM, min clásico y descriptor de CDN; jQuery UI `1.14.2` en vendor clásico y temas; widgets faltantes completos; callback de `.load()` verificado en navegador.
- S4 — Empaquetado: `0.1.0`, `private` fuera, `files` con whitelist, `repository.directory`, `author`, `publishConfig.access: public`, `engines` fuera, `LICENSE` ISC y `README.md` de consumidor.
- S5 — Verificación: `pnpm pack`, revisión del tarball, `publish --dry-run` e instalación en un proyecto temporal fuera del repo.
- S6 — No regresión: el demo funciona igual con `engine=jquery` y con `engine=vanilla`; ningún otro paquete se toca.

## Tasks

- [ ] T1 — S1 — inline — branch, spec, plan y ODD.
- [ ] T2 — S1 — inline — `git mv` a `v6`, `@version 6.0.0`, imports, `.d.ts`, docs y tests.
- [ ] T3 — S2 — inline — autolocalización de assets y opciones `pathThemes`/`assetsBase`.
- [ ] T4 — S3 — inline — jQuery 4.1.0, jQuery UI 1.14.2, vendor ESM y widgets.
- [ ] T5 — S4 — inline — metadata, `files`, LICENSE y README.
- [ ] T6 — S5 — inline — pack, tarball y dry-run.
- [ ] T7 — S6 — inline — instalación del tarball fuera del repo, smoke de ambos motores y cierre.

## Log

- L1 (2026-12-13, pedido original, verbatim): ver `odd/tasks/18-caracterizacion-jquery-spa-core.md` → L1. El pedido cubre las dos specs; esta es la parte de publicación.
- L2 (2026-12-13, decisión de versión y generación, verbatim):

```text
Mi propuesta es 0.1.0 y v6 para el plugin, porque antes tenia el plugin
en v1, v2, v3, v4 y v5 para el resto de proyectos sin subir a NPM Ya
con v6 es como si empezara de cero para un desarrollo serio.
```

- L3 (2026-12-13, jQuery estable, verbatim):

```text
-  utilizar la ultima libreria de jquery estable, creo que es la 4.1.0.
```

- L4 (2026-12-13, orden y ubicación del plan, verbatim):

```text
Lo que veas mejor. eso si deja el plan en references.
```

- L5 (2026-12-13, decisiones del agente): orden `SPEC 18 → SPEC 19` en la misma rama, con commits separados por unidad (tests · rename+autolocalización · jQuery y UI · metadata) para que el dueño pueda revisar y partir la entrega si quiere. La versión npm y la generación de la carpeta son ejes distintos: `0.1.x` = fix dentro de v6, `0.2.0` = cambio con posible ruptura pre-1.0, `1.0.0` = API estable; la carpeta sólo cambia cuando cambia el contrato de integración (v7 = quitar el vendor y declarar peers). El agente termina en `publish --dry-run`: publicar requiere `npm login` y 2FA del dueño.
