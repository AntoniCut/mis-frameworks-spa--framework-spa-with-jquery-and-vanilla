/*
    *  --------------------------------------------------------------------------------------------  *
    *  -----  fixture-globals.d.ts  --  /packages/jquery-spa-core/test/fixtures/  -----  *
    *  --------------------------------------------------------------------------------------------  *
*/



/**
 * -------------------------------------------------
 * -----  `estado compartido de los fixtures`  -----
 * -------------------------------------------------
 * - Globals que los módulos de ruta leen al importarse y que el test publica antes de montar la SPA.
 * - Viven en `globalThis` porque `import()` no recibe parámetros: es el único canal entre el
 *   arranque del plugin y el módulo de ruta que se evalúa.
 */

/** - `base del servidor de fixtures, publicada por el test antes de cada navegación` */
declare var __FIXTURE_BASE__: string | undefined;

/** - `nombres de los módulos de ruta importados, en orden de import` */
declare var __loadedRouteModules: string[] | undefined;

/** - `cantidad de intentos de import del módulo de ruta roto` */
declare var __brokenRouteImports: number | undefined;
